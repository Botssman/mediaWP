// mot-picker-selected.js
// Скрипт подключается только на странице ?page=media-on-target (внутри окна пикера)

(function () {
  try {
    var params = new URLSearchParams(window.location.search);
    var selectedRaw = params.get("mot_selected") || "";
    var usedIds = {};
    if (selectedRaw) {
      selectedRaw
        .split(",")
        .map(function (s) {
          return s.trim();
        })
        .filter(Boolean)
        .forEach(function (id) {
          usedIds[String(id)] = true;
        });
    }

    function isUsedId(id) {
      return !!usedIds[String(id)];
    }

    // Пометить элементы, которые уже используются в галерее
    function markUsedCards() {
      var cards = document.querySelectorAll(
        "[data-id], [data-attachment-id], [data-media-id]"
      );
      cards.forEach(function (el) {
        var id =
          el.getAttribute("data-attachment-id") ||
          el.getAttribute("data-id") ||
          el.getAttribute("data-media-id");
        if (!id) return;
        if (!isUsedId(id)) return;

        el.classList.add("mot-used");
        el.classList.add("selected");
      });
    }

    // Запрет кликов по уже используемым элементам (чтобы нельзя было снять выбор/перевыбрать)
    function blockClicksOnUsed() {
      document.addEventListener(
        "click",
        function (e) {
          var target = e.target;
          if (!target) return;

          var card = target.closest(
            ".mot-used, .media-item.mot-used, [data-attachment-id].mot-used"
          );
          if (!card) return;

          // блокируем любые попытки изменить их состояние
          e.stopImmediatePropagation();
          e.stopPropagation();
          e.preventDefault();
        },
        true
      );
    }

    // Патчим postMessage‑отправку, чтобы не отправлять уже использующиеся ID
    (function patchPostMessage() {
      var originalPostMessage = window.postMessage;
      window.postMessage = function (message, targetOrigin, transfer) {
        try {
          if (message && message.type === "mot-select-media") {
            var attachments = [];

            if (Array.isArray(message.attachments)) {
              message.attachments.forEach(function (att) {
                if (!att || typeof att.id === "undefined") return;
                if (isUsedId(att.id)) return;
                attachments.push(att);
              });
            }

            var single = message.attachment || null;
            if (single && typeof single.id !== "undefined") {
              if (!isUsedId(single.id)) {
                attachments.push(single);
              }
            }

            // заменяем поля
            if (!attachments.length) {
              // если ничего нового не выбрано — можно просто не слать,
              // но для надёжности шлём пустой список attachments
              message.attachments = [];
              delete message.attachment;
            } else {
              message.attachments = attachments;
              delete message.attachment;
            }
          }
        } catch (e) {
          console.warn("MOT SELECTED overlay error:", e);
        }

        return originalPostMessage.call(
          window,
          message,
          targetOrigin,
          transfer
        );
      };
    })();

    if (
      document.readyState === "complete" ||
      document.readyState === "interactive"
    ) {
      markUsedCards();
      blockClicksOnUsed();
    } else {
      document.addEventListener("DOMContentLoaded", function () {
        markUsedCards();
        blockClicksOnUsed();
      });
    }

    // На случай динамической догрузки — повторно помечаем элементы
    setInterval(markUsedCards, 1500);
  } catch (e) {
    console.warn("MOT SELECTED overlay init error:", e);
  }
})();
