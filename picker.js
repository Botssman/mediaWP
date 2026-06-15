console.log("MOT BRIDGE: script loaded");

window.MediaOnTargetPicker = window.MediaOnTargetPicker || {};
MediaOnTargetPicker.currentField = null;
MediaOnTargetPicker._pollTimer = null;

/**
 * Резерв: опрос localStorage на наличие выбора из попапа.
 * Ожидаем ключ motPickerSelection с JSON:
 * { attachments: [{id, url}, ...] }
 */
MediaOnTargetPicker._startPollingSelection = function () {
  if (MediaOnTargetPicker._pollTimer) {
    clearInterval(MediaOnTargetPicker._pollTimer);
  }

  MediaOnTargetPicker._pollTimer = setInterval(function () {
    try {
      var raw = localStorage.getItem("motPickerSelection");
      if (!raw) return;

      localStorage.removeItem("motPickerSelection");

      var data = null;
      try {
        data = JSON.parse(raw);
      } catch (e) {
        console.warn("MOT: invalid motPickerSelection JSON", e);
        return;
      }

      if (
        !data ||
        !Array.isArray(data.attachments) ||
        !data.attachments.length
      ) {
        return;
      }

      console.log("MOT: got selection from localStorage =", data);

      window.postMessage(
        {
          type: "mot-select-media",
          attachments: data.attachments,
        },
        window.location.origin
      );
    } catch (e) {
      console.warn("MOT: error while polling motPickerSelection", e);
    }
  }, 500);
};

function isMotMediaPage() {
  try {
    var params = new URLSearchParams(window.location.search);
    return params.get("page") === "media-on-target";
  } catch (e) {
    return false;
  }
}

/**
 * Получить список ID, уже находящихся в ACF-галерее.
 *
 * 1) Сначала пробуем прочитать основной hidden input с CSV
 * 2) Если он пустой — читаем ID из DOM (.acf-gallery-attachment[data-id])
 */
function getExistingGalleryIds(galleryWrapper) {
  var ids = [];

  if (!galleryWrapper) return ids;

  // 1) основной hidden input с CSV
  var baseInput = galleryWrapper.querySelector(
    'input[type="hidden"][name^="acf["]'
  );
  if (baseInput && baseInput.value && baseInput.value.trim() !== "") {
    baseInput.value
      .split(",")
      .map(function (s) {
        return s.trim();
      })
      .filter(Boolean)
      .forEach(function (id) {
        ids.push(String(id));
      });
  }

  // 2) если пока ничего не нашли — пробуем собрать из DOM
  if (!ids.length) {
    var domAttachments = galleryWrapper.querySelectorAll(
      ".acf-gallery-attachment"
    );
    domAttachments.forEach(function (item) {
      var id = item.dataset && item.dataset.id ? item.dataset.id : null;
      if (id) {
        ids.push(String(id));
      }
    });
  }

  return ids;
}

/**
 * Открыть наше окно-пикер для конкретного ACF-поля (image/gallery/repeater).
 * В URL пробрасываем:
 * - mot_multiple: 0/1
 * - mot_selected: список ID, если это галерея.
 */
MediaOnTargetPicker.openForField = function (fieldEl) {
  this.currentField = fieldEl;

  MediaOnTargetPicker._startPollingSelection();

  var w = 1200;
  var h = 750;
  var left = window.screenX + (window.outerWidth - w) / 2;
  var top = window.screenY + (window.outerHeight - h) / 2;

  var isGallery =
    !!fieldEl.closest(".acf-gallery") ||
    fieldEl.classList.contains("acf-field-gallery") ||
    fieldEl.classList.contains("acf-gallery");
  var isInRepeater = !!fieldEl.closest('.acf-field[data-type="repeater"]');
  var explicitMultiple = fieldEl.dataset.motMultiple === "1";

  var isMultiple = isGallery || isInRepeater || explicitMultiple;

  var url = new URL(this.pickerUrl, window.location.origin);
  url.searchParams.set("mot_mode", "picker");
  url.searchParams.set("mot_multiple", isMultiple ? "1" : "0");

  // если это галерея — пробрасываем уже выбранные ID
  if (isGallery) {
    var galleryWrapper =
      fieldEl.querySelector(".acf-gallery") ||
      fieldEl.closest(".acf-gallery") ||
      fieldEl;

    var existingIds = getExistingGalleryIds(galleryWrapper);
    if (existingIds.length) {
      url.searchParams.set("mot_selected", existingIds.join(","));
    }
  }

  window.open(
    url.toString(),
    "motMediaPicker",
    "width=" +
      w +
      ",height=" +
      h +
      ",top=" +
      top +
      ",left=" +
      left +
      ",resizable=yes,scrollbars=yes"
  );
};

// На страницах ACF перехватываем клики по кнопкам выбора
if (!isMotMediaPage()) {
  document.addEventListener(
    "click",
    function (e) {
      var target = e.target;
      if (!target) return;

      // Image field "Добавить изображение"
      var imageAddButton = target.closest(".acf-field-image [data-name='add']");
      if (imageAddButton) {
        e.preventDefault();
        e.stopImmediatePropagation();
        e.stopPropagation();

        var imageFieldEl = imageAddButton.closest(".acf-field-image");
        if (imageFieldEl) {
          MediaOnTargetPicker.openForField(imageFieldEl);
        }

        return false;
      }

      // Gallery field "Добавить изображения"
      var galleryAddButton = target.closest(
        ".acf-field-gallery .acf-gallery-add, .acf-gallery .acf-gallery-add"
      );
      if (galleryAddButton) {
        e.preventDefault();
        e.stopImmediatePropagation();
        e.stopPropagation();

        var galleryFieldEl =
          galleryAddButton.closest(".acf-field-gallery") ||
          galleryAddButton.closest(".acf-gallery");
        if (galleryFieldEl) {
          MediaOnTargetPicker.openForField(galleryFieldEl);
        }

        return false;
      }

      // Удаление изображения из image-поля
      var removeButton = target.closest(
        ".acf-field-image [data-name='remove']"
      );
      if (removeButton) {
        setTimeout(function () {
          var field = removeButton.closest(".acf-field-image");
          if (!field) return;

          field.classList.remove("has-value");

          var addBtn = field.querySelector("[data-name='add']");
          if (addBtn) {
            addBtn.textContent = "Добавить изображение";
          }
        }, 0);

        return;
      }
    },
    true
  );
}

/**
 * Помощник: мы внутри repeater'а? (DOM-элемент)
 */
function findParentRepeaterFieldElement(imageFieldEl) {
  var repeaterEl = imageFieldEl.closest('.acf-field[data-type="repeater"]');
  return repeaterEl || null;
}

/**
 * DOM-хелпер: записать картинку в конкретное .acf-field-image
 */
function fillImageFieldDom(imageFieldEl, attachment) {
  if (!imageFieldEl || !attachment) return;

  var hiddenInput = imageFieldEl.querySelector("input[type='hidden']");
  if (hiddenInput) {
    hiddenInput.value = attachment.id;
    hiddenInput.dispatchEvent(new Event("change", { bubbles: true }));
  }

  var img = imageFieldEl.querySelector("img");
  if (img && attachment.url) {
    img.src = attachment.url;
  }

  imageFieldEl.classList.add("has-value");

  var addBtn = imageFieldEl.querySelector("[data-name='add']");
  var removeBtn = imageFieldEl.querySelector("[data-name='remove']");

  if (addBtn) {
    addBtn.textContent = "Заменить изображение";
  }
  if (removeBtn) {
    removeBtn.style.display = "";
  }
}

/**
 * В новой строке репитера найти первое .acf-field[data-type="image"] (DOM).
 */
function getFirstImageFieldDomInRow(rowEl) {
  if (!rowEl) return null;
  return rowEl.querySelector('.acf-field[data-type="image"]');
}

/**
 * Проверить, пустое ли image-поле (нет ID в hidden).
 */
function isImageFieldEmpty(imageFieldEl) {
  if (!imageFieldEl) return false;
  var hiddenInput = imageFieldEl.querySelector("input[type='hidden']");
  return !hiddenInput || !hiddenInput.value;
}

/**
 * Основной обработчик выбора из React-пикера.
 * Ожидает:
 * - data.attachment  (один файл)
 * - data.attachments (несколько файлов, для галереи/репитера)
 */
window.addEventListener("message", function (e) {
  var data = e.data || {};
  if (!data || data.type !== "mot-select-media") return;
  if (!MediaOnTargetPicker.currentField) return;

  var field = MediaOnTargetPicker.currentField;

  var attachments = [];
  if (Array.isArray(data.attachments) && data.attachments.length) {
    attachments = data.attachments;
  } else if (data.attachment) {
    attachments = [data.attachment];
  }

  if (!attachments.length) return;

  console.log(
    "MOT message handler field =",
    field,
    "attachments =",
    attachments
  );

  // === Галерея ===
  var galleryWrapper =
    field.querySelector(".acf-gallery") ||
    field.closest(".acf-gallery") ||
    field;

  if (galleryWrapper && galleryWrapper.classList.contains("acf-gallery")) {
    console.log("MOT gallery wrapper detected =", galleryWrapper);

    var baseInput = galleryWrapper.querySelector(
      'input[type="hidden"][name^="acf["]'
    );
    console.log("MOT gallery hidden input =", baseInput);

    if (!baseInput) {
      MediaOnTargetPicker.currentField = null;
      return;
    }

    // 1) читаем текущие ID (теперь и из hidden, и из DOM)
    var existingIds = getExistingGalleryIds(galleryWrapper);

    // 2) добавляем новые ID, без дублей
    var newIds = attachments.map(function (att) {
      return String(att.id);
    });

    var allIds = [];
    var seen = {};

    existingIds.concat(newIds).forEach(function (id) {
      if (!id) return;
      if (seen[id]) return;
      seen[id] = true;
      allIds.push(id);
    });

    console.log("MOT gallery allIds =", allIds);

    // 3) обновляем value hidden (CSV)
    baseInput.value = allIds.join(",");
    baseInput.dispatchEvent(new Event("change", { bubbles: true }));

    // 4) аккуратно синхронизируем DOM .acf-gallery-attachments
    var attachmentsContainer = galleryWrapper.querySelector(
      ".acf-gallery-attachments"
    );

    if (attachmentsContainer) {
      // карта: id -> attachment (только новые)
      var attachmentMap = {};
      attachments.forEach(function (att) {
        if (!att || !att.id) return;
        attachmentMap[String(att.id)] = att;
      });

      // текущее множество id в allIds
      var allIdsSet = {};
      allIds.forEach(function (id) {
        allIdsSet[String(id)] = true;
      });

      // существующие DOM-элементы
      var existingItems = Array.prototype.slice.call(
        attachmentsContainer.querySelectorAll(".acf-gallery-attachment")
      );

      // удаляем те, чьих id больше нет в allIds
      existingItems.forEach(function (item) {
        var itemId = item.dataset.id || "";
        if (!allIdsSet[itemId]) {
          if (item.parentNode) {
            item.parentNode.removeChild(item);
          }
        }
      });

      // собираем id, которые уже представлены в DOM
      var domIds = {};
      var currentItems = Array.prototype.slice.call(
        attachmentsContainer.querySelectorAll(".acf-gallery-attachment")
      );
      currentItems.forEach(function (item) {
        var itemId = item.dataset.id || "";
        if (itemId) {
          domIds[itemId] = true;
        }
      });

      // добавляем недостающие карточки только для тех ID, которых ещё нет в DOM
      allIds.forEach(function (id) {
        var idStr = String(id);
        if (domIds[idStr]) return; // уже есть в DOM

        var att = attachmentMap[idStr] || null;

        var item = document.createElement("div");
        item.className = "acf-gallery-attachment -image";
        item.dataset.id = idStr;

        // скрытый input
        var hidden = document.createElement("input");
        hidden.type = "hidden";
        hidden.name = baseInput.name + "[]";
        hidden.value = idStr;
        item.appendChild(hidden);

        // миниатюра только если у нас есть url
        if (att && att.url) {
          var margin = document.createElement("div");
          margin.className = "margin";

          var thumb = document.createElement("div");
          thumb.className = "thumbnail";

          var img = document.createElement("img");
          img.src = att.url;

          thumb.appendChild(img);
          margin.appendChild(thumb);
          item.appendChild(margin);
        }

        attachmentsContainer.appendChild(item);
      });
    }

    MediaOnTargetPicker.currentField = null;
    return;
  }

  // === Обычное image-поле (в том числе в репитере) ===
  var isImageField = field.classList.contains("acf-field-image");
  if (!isImageField) {
    var galleryInput = field.querySelector("input[type='hidden']");
    if (galleryInput) {
      var idsFallback = attachments.map(function (att) {
        return att.id;
      });
      galleryInput.value = idsFallback.join(",");
      galleryInput.dispatchEvent(new Event("change", { bubbles: true }));
    }
    MediaOnTargetPicker.currentField = null;
    return;
  }

  var repeaterEl = findParentRepeaterFieldElement(field);

  if (!repeaterEl || attachments.length === 1) {
    fillImageFieldDom(field, attachments[0]);
    MediaOnTargetPicker.currentField = null;
    return;
  }

  // Репитер с несколькими картинками
  try {
    var allRows = Array.prototype.slice.call(
      repeaterEl.querySelectorAll("tr.acf-row:not(.acf-clone)")
    );

    var currentRowEl = field.closest("tr.acf-row");
    var startIndex = 0;
    if (currentRowEl) {
      for (var i = 0; i < allRows.length; i++) {
        if (allRows[i] === currentRowEl) {
          startIndex = i;
          break;
        }
      }
    }

    var attIndex = 0;

    for (var rowIndex = startIndex; rowIndex < allRows.length; rowIndex++) {
      if (attIndex >= attachments.length) break;
      var rowEl = allRows[rowIndex];
      var imageFieldEl = getFirstImageFieldDomInRow(rowEl);
      if (!imageFieldEl) continue;

      if (!isImageFieldEmpty(imageFieldEl)) continue;

      var att = attachments[attIndex++];
      fillImageFieldDom(imageFieldEl, att);
    }

    while (attIndex < attachments.length) {
      var attMore = attachments[attIndex++];

      var newRowEl = null;

      if (window.acf && typeof acf.getField === "function") {
        var repeaterField = acf.getField(repeaterEl);
        if (repeaterField && typeof repeaterField.add === "function") {
          var newRowField = repeaterField.add();
          if (newRowField && newRowField.$el) {
            newRowEl = newRowField.$el[0];
          }
        }
      }

      if (!newRowEl) {
        var addBtn = repeaterEl.querySelector(".acf-repeater-add-row");
        if (!addBtn) break;

        addBtn.click();

        var rowsAll = repeaterEl.querySelectorAll("tr.acf-row:not(.acf-clone)");
        if (!rowsAll.length) break;
        newRowEl = rowsAll[rowsAll.length - 1];
      }

      if (!newRowEl) break;

      var imageFieldElNew = getFirstImageFieldDomInRow(newRowEl);
      if (imageFieldElNew) {
        fillImageFieldDom(imageFieldElNew, attMore);
      }
    }
  } catch (err) {
    console.warn("MOT: error while auto-filling repeater", err);
  }

  MediaOnTargetPicker.currentField = null;
});

// хук на удаление image-поля
if (window.acf && typeof acf.addAction === "function") {
  acf.addAction("remove_field/type=image", function ($field) {
    try {
      var field = $field[0];
      if (!field) return;

      field.classList.remove("has-value");

      var addBtn = field.querySelector("[data-name='add']");
      if (addBtn) {
        addBtn.textContent = "Добавить изображение";
      }
    } catch (e) {
      console.warn("MOT: remove_field/type=image hook error", e);
    }
  });
}
