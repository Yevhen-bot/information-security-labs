import MD5 from "./md5f.js";

const API_URL = "http://localhost:5000/api/lab2";

document.addEventListener("DOMContentLoaded", function () {
  const textRadio = document.getElementById("inputTypeText");
  const fileRadio = document.getElementById("inputTypeFile");
  const textSection = document.getElementById("textInputSection");
  const fileSection = document.getElementById("fileInputSection");

  const textInput = document.getElementById("textInput");
  const btnHashText = document.getElementById("btnHashText");
  const textHashResult = document.getElementById("textHashResult");
  const btnSaveTextHash = document.getElementById("btnSaveTextHash");

  const fileInput = document.getElementById("fileInput");
  const btnHashFile = document.getElementById("btnHashFile");
  const fileHashResult = document.getElementById("fileHashResult");
  const btnSaveFileHash = document.getElementById("btnSaveFileHash");
  const progressContainer = document.getElementById("progressContainer");
  const fileProgress = document.getElementById("fileProgress");
  const progressText = document.getElementById("progressText");

  const checkFileInput = document.getElementById("checkFileInput");
  const expectedHashInput = document.getElementById("expectedHashInput");
  const expectedHashFile = document.getElementById("expectedHashFile");
  const btnCheckIntegrity = document.getElementById("btnCheckIntegrity");
  const integrityResultText = document.getElementById("integrityResultText");

  function updateVisibility() {
    if (textRadio && textRadio.checked) {
      textSection.classList.add("active");
      fileSection.classList.remove("active");
    } else if (fileRadio && fileRadio.checked) {
      fileSection.classList.add("active");
      textSection.classList.remove("active");
    }
  }

  if (textRadio) {
    textRadio.addEventListener("change", updateVisibility);
  }
  if (fileRadio) {
    fileRadio.addEventListener("change", updateVisibility);
  }

  updateVisibility();

  btnHashText.addEventListener("click", async () => {
    const text = textInput.value;

    try {
      btnHashText.disabled = true;
      btnHashText.textContent = "Обчислення...";

      const response = await fetch(`${API_URL}/hash`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      const data = await response.json();

      if (data.error) {
        alert("Помилка: " + data.error);
      } else {
        textHashResult.value = data.hash;
      }
    } catch (error) {
      alert("Помилка: " + error.message);
    } finally {
      btnHashText.disabled = false;
      btnHashText.textContent = "Обчислити MD5";
    }
  });

  btnSaveTextHash.addEventListener("click", () => {
    const hash = textHashResult.value;
    if (hash) {
      downloadFile(hash, "hash.txt");
    }
  });

  btnHashFile.addEventListener("click", () => {
    const file = fileInput.files[0];

    if (!file) {
      alert("Будь ласка, оберіть файл");
      return;
    }

    btnHashFile.disabled = true;
    btnHashFile.textContent = "Обчислення...";
    progressContainer.style.display = "block";
    fileProgress.value = 0;
    progressText.textContent = "0%";
    fileHashResult.value = "";

    const md5 = new MD5();
    const chunkSize = 2 * 1024 * 1024;
    let offset = 0;
    const reader = new FileReader();

    reader.onload = function (e) {
      md5.update(new Uint8Array(e.target.result));
      offset += chunkSize;

      const percent = Math.min(100, Math.round((offset / file.size) * 100));
      fileProgress.value = percent;
      progressText.textContent = `${percent}%`;

      if (offset < file.size) {
        readNextChunk();
      } else {
        fileHashResult.value = md5.finalize().toLowerCase();
        btnHashFile.disabled = false;
        btnHashFile.textContent = "Обчислити MD5";
        progressText.textContent = "Готово!";
      }
    };

    reader.onerror = function () {
      alert("Помилка читання файлу");
      btnHashFile.disabled = false;
      btnHashFile.textContent = "Обчислити MD5";
    };

    function readNextChunk() {
      const slice = file.slice(offset, offset + chunkSize);
      reader.readAsArrayBuffer(slice);
    }

    readNextChunk();
  });

  btnSaveFileHash.addEventListener("click", () => {
    const hash = fileHashResult.value;
    if (hash) {
      downloadFile(hash, "hash.txt");
    }
  });

  expectedHashFile.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (file) {
      try {
        const text = await readFileAsText(file);
        expectedHashInput.value = text.trim();
      } catch (error) {
        alert("Помилка читання файлу: " + error.message);
      }
    }
  });

  btnCheckIntegrity.addEventListener("click", () => {
    const file = checkFileInput.files[0];
    const expectedHash = expectedHashInput.value.trim().toLowerCase();

    if (!file || !expectedHash) {
      alert("Будь ласка, оберіть файл та введіть еталонний хеш");
      return;
    }

    btnCheckIntegrity.disabled = true;
    btnCheckIntegrity.textContent = "Перевірка...";
    integrityResultText.textContent = "Читання файлу...";
    integrityResultText.className = "integrity-result";

    const md5 = new MD5();
    const chunkSize = 2 * 1024 * 1024;
    let offset = 0;
    const reader = new FileReader();

    reader.onload = function (e) {
      md5.update(new Uint8Array(e.target.result));
      offset += chunkSize;

      if (offset < file.size) {
        readNextChunk();
      } else {
        const calculatedHash = md5.finalize().toLowerCase();

        if (calculatedHash === expectedHash) {
          integrityResultText.innerHTML = `<span style="color: #2e7d32;">✓ Файл цілісний - хеші співпадають</span><br><small>Хеш: ${calculatedHash}</small>`;
          integrityResultText.className = "integrity-result success";
        } else {
          integrityResultText.innerHTML = `<span style="color: #c62828;">✗ ПОПЕРЕДЖЕННЯ: Хеші НЕ співпадають!</span><br><small>Обчислено: ${calculatedHash}<br>Очікувалось: ${expectedHash}</small>`;
          integrityResultText.className = "integrity-result error";
        }

        btnCheckIntegrity.disabled = false;
        btnCheckIntegrity.textContent = "Перевірити цілісність";
      }
    };

    function readNextChunk() {
      const slice = file.slice(offset, offset + chunkSize);
      reader.readAsArrayBuffer(slice);
    }

    readNextChunk();
  });

  function readFileAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    });
  }

  function downloadFile(content, filename) {
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
});
