// src/pages/media/hooks/usePickerActions.js
import { getPickerConfig, getPreselectedIdsFromUrl } from "../pickerConfig";

const { mode: MOT_MODE, multiple: PICKER_MULTIPLE } = getPickerConfig();
const IS_PICKER = MOT_MODE === "picker";
const PRESELECTED_IDS = getPreselectedIdsFromUrl();

function sendSelectionToParent({ files, multiple }) {
  if (!files || !files.length) return;

  const targetWindow = window.opener || window.parent;
  if (!targetWindow) {
    console.warn("MOT: no opener/parent window");
    return;
  }

  if (!multiple) {
    const file = files[0];
    if (!file) return;

    const payload = {
      type: "mot-select-media",
      attachment: {
        id: file.id,
        url: file.url,
      },
    };

    targetWindow.postMessage(payload, "*");
    window.close();
    return;
  }

  const attachments = files.map((f) => ({
    id: f.id,
    url: f.url,
  }));

  const payload =
    multiple && attachments.length > 1
      ? { type: "mot-select-media", attachments }
      : { type: "mot-select-media", attachment: attachments[0] };

  targetWindow.postMessage(payload, "*");
  window.close();
}

export function usePickerActions({ files, selectedIds, setSelectedIds }) {
  const handleChooseFileForParentSingle = (file) => {
    if (!IS_PICKER || !file) return;
    sendSelectionToParent({ files: [file], multiple: false });
  };

  const handleSubmitMultipleToParent = () => {
    if (!IS_PICKER || !PICKER_MULTIPLE || !selectedIds.length) return;

    const newSelectedIds = selectedIds.filter(
      (id) => !PRESELECTED_IDS.includes(id)
    );
    if (!newSelectedIds.length) {
      window.close();
      return;
    }

    const selectedFiles = files.filter((item) =>
      newSelectedIds.includes(item.id)
    );
    if (!selectedFiles.length) return;

    sendSelectionToParent({ files: selectedFiles, multiple: true });
  };

  return {
    IS_PICKER,
    PICKER_MULTIPLE,
    PRESELECTED_IDS,
    handleChooseFileForParentSingle,
    handleSubmitMultipleToParent,
  };
}
