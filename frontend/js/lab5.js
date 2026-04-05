const API_URL = "http://localhost:5000/api/lab5";

document.addEventListener("DOMContentLoaded", function () {
  const mainTabs = document.querySelectorAll(
    ".lab-container > .tabs > .tab-btn",
  );
  const mainContents = document.querySelectorAll(
    ".lab-container > .tab-content",
  );

  mainTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const targetId = tab.id.replace("Tab", "Section");
      mainTabs.forEach((t) => t.classList.remove("active"));
      mainContents.forEach((c) => c.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById(targetId).classList.add("active");
    });
  });

  const signSubTabs = document.querySelectorAll(
    "#signSection .tabs > .tab-btn",
  );
  const signSubContents = document.querySelectorAll(
    "#signSection .sign-sub-content",
  );

  signSubTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const targetId = tab.id.replace("Tab", "Section");
      signSubTabs.forEach((t) => t.classList.remove("active"));
      signSubContents.forEach((c) => c.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById(targetId).classList.add("active");
    });
  });

  const generateKeysBtn = document.getElementById("generateKeysBtn");
  const generateKeysResult = document.getElementById("generateKeysResult");

  generateKeysBtn.addEventListener("click", async () => {
    try {
      generateKeysBtn.disabled = true;
      generateKeysBtn.textContent = "Генерація...";

      const response = await fetch(`${API_URL}/keys/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const data = await response.json();

      if (data.error) {
        generateKeysResult.innerHTML = `<span style="color: #c62828;">Помилка: ${data.error}</span>`;
      } else {
        downloadKeyFile(data.publicKey, "public.pem");
        downloadKeyFile(data.privateKey, "private.pem");

        generateKeysResult.innerHTML = `
          <div style="padding: 15px; background: #e8f5e9; border-radius: 5px;">
            <strong>Ключі DSA згенеровано та завантажено!</strong><br>
            <small>public.pem та private.pem</small>
          </div>
        `;
      }
    } catch (error) {
      generateKeysResult.innerHTML = `<span style="color: #c62828;">Помилка: ${error.message}</span>`;
    } finally {
      generateKeysBtn.disabled = false;
      generateKeysBtn.textContent = "Згенерувати та завантажити";
    }
  });

  const uploadPublicKey = document.getElementById("uploadPublicKey");
  const uploadPrivateKey = document.getElementById("uploadPrivateKey");
  const uploadKeysBtn = document.getElementById("uploadKeysBtn");
  const uploadKeysResult = document.getElementById("uploadKeysResult");

  uploadKeysBtn.addEventListener("click", async () => {
    const publicFile = uploadPublicKey.files[0];
    const privateFile = uploadPrivateKey.files[0];

    if (!publicFile || !privateFile) {
      alert("Будь ласка, оберіть обидва файли ключів");
      return;
    }

    try {
      uploadKeysBtn.disabled = true;
      uploadKeysBtn.textContent = "Завантаження...";

      const publicKey = await readFileAsText(publicFile);
      const privateKey = await readFileAsText(privateFile);

      const response = await fetch(`${API_URL}/keys/upload`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicKey, privateKey }),
      });

      const data = await response.json();

      if (data.error) {
        uploadKeysResult.innerHTML = `<span style="color: #c62828;">Помилка: ${data.error}</span>`;
      } else {
        uploadKeysResult.innerHTML = `
          <div style="padding: 15px; background: #e8f5e9; border-radius: 5px;">
            <strong>Ключі завантажено на сервер!</strong>
          </div>
        `;
      }
    } catch (error) {
      uploadKeysResult.innerHTML = `<span style="color: #c62828;">Помилка: ${error.message}</span>`;
    } finally {
      uploadKeysBtn.disabled = false;
      uploadKeysBtn.textContent = "Завантажити ключі";
    }
  });

  const signStringBtn = document.getElementById("signStringBtn");
  const signStringResult = document.getElementById("signStringResult");
  const signStringPrivateKey = document.getElementById("signStringPrivateKey");

  signStringBtn.addEventListener("click", async () => {
    const text = document.getElementById("signStringText").value;
    if (!text) {
      alert("Будь ласка, введіть текст для підписання");
      return;
    }

    try {
      signStringBtn.disabled = true;
      signStringBtn.textContent = "Підписання...";

      let privateKey = null;
      if (signStringPrivateKey.files[0]) {
        privateKey = await readFileAsText(signStringPrivateKey.files[0]);
      }

      const response = await fetch(`${API_URL}/sign/string`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, privateKey }),
      });

      const data = await response.json();

      if (data.error) {
        signStringResult.innerHTML = `<span style="color: #c62828;">Помилка: ${data.error}</span>`;
      } else {
        downloadSignatureFile(data.signature, "signature.sig");

        signStringResult.innerHTML = `
          <div style="padding: 15px; background: #e8f5e9; border-radius: 5px;">
            <strong>Рядок підписано!</strong><br>
            <small>Підпис збережено у файл signature.sig</small><br><br>
            <strong>Підпис (hex):</strong><br>
            <textarea readonly style="width: 100%; height: 80px; font-family: monospace; font-size: 11px;">${data.signature}</textarea>
          </div>
        `;
      }
    } catch (error) {
      signStringResult.innerHTML = `<span style="color: #c62828;">Помилка: ${error.message}</span>`;
    } finally {
      signStringBtn.disabled = false;
      signStringBtn.textContent = "Підписати рядок";
    }
  });

  const signFileBtn = document.getElementById("signFileBtn");
  const signFileResult = document.getElementById("signFileResult");
  const signFileInput = document.getElementById("signFileInput");
  const signFilePrivateKey = document.getElementById("signFilePrivateKey");

  signFileBtn.addEventListener("click", async () => {
    const file = signFileInput.files[0];
    if (!file) {
      alert("Будь ласка, оберіть файл для підписання");
      return;
    }

    try {
      signFileBtn.disabled = true;
      signFileBtn.textContent = "Підписання...";

      const fileBase64 = await readFileAsBase64(file);

      let privateKey = null;
      if (signFilePrivateKey.files[0]) {
        privateKey = await readFileAsText(signFilePrivateKey.files[0]);
      }

      const response = await fetch(`${API_URL}/sign/file`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ file: fileBase64, privateKey }),
      });

      const data = await response.json();

      if (data.error) {
        signFileResult.innerHTML = `<span style="color: #c62828;">Помилка: ${data.error}</span>`;
      } else {
        downloadSignatureFile(data.signature, `${file.name}.sig`);

        signFileResult.innerHTML = `
          <div style="padding: 15px; background: #e8f5e9; border-radius: 5px;">
            <strong>Файл підписано!</strong><br>
            <small>Підпис збережено у файл ${file.name}.sig</small><br><br>
            <strong>Підпис (hex):</strong><br>
            <textarea readonly style="width: 100%; height: 80px; font-family: monospace; font-size: 11px;">${data.signature}</textarea>
          </div>
        `;
      }
    } catch (error) {
      signFileResult.innerHTML = `<span style="color: #c62828;">Помилка: ${error.message}</span>`;
    } finally {
      signFileBtn.disabled = false;
      signFileBtn.textContent = "Підписати файл";
    }
  });

  const verifyBtn = document.getElementById("verifyBtn");
  const verifyResult = document.getElementById("verifyResult");
  const verifyFile = document.getElementById("verifyFile");
  const verifySignature = document.getElementById("verifySignature");
  const verifyPublicKey = document.getElementById("verifyPublicKey");

  verifyBtn.addEventListener("click", async () => {
    const file = verifyFile.files[0];
    const sigFile = verifySignature.files[0];

    if (!file) {
      alert("Будь ласка, оберіть файл для перевірки");
      return;
    }

    if (!sigFile) {
      alert("Будь ласка, оберіть файл підпису");
      return;
    }

    try {
      verifyBtn.disabled = true;
      verifyBtn.textContent = "Перевірка...";

      const fileBase64 = await readFileAsBase64(file);
      const signature = await readFileAsText(sigFile);

      let publicKey = null;
      if (verifyPublicKey.files[0]) {
        publicKey = await readFileAsText(verifyPublicKey.files[0]);
      }

      const response = await fetch(`${API_URL}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          file: fileBase64,
          signature: signature.trim(),
          publicKey,
        }),
      });

      const data = await response.json();

      if (data.error) {
        verifyResult.innerHTML = `<span style="color: #c62828;">Помилка: ${data.error}</span>`;
      } else {
        if (data.valid) {
          verifyResult.innerHTML = `
            <div style="padding: 15px; background: #e8f5e9; border-radius: 5px; border: 2px solid #4caf50;">
              <strong style="color: #2e7d32; font-size: 18px;">Підпис ПРАВИЛЬНИЙ</strong><br><br>
              <small>Документ не був змінений після підписання.</small>
            </div>
          `;
        } else {
          verifyResult.innerHTML = `
            <div style="padding: 15px; background: #ffebee; border-radius: 5px; border: 2px solid #f44336;">
              <strong style="color: #c62828; font-size: 18px;">Підпис НЕПРАВИЛЬНИЙ</strong><br><br>
              <small>Документ був змінений або підпис створений іншим ключем.</small>
            </div>
          `;
        }
      }
    } catch (error) {
      verifyResult.innerHTML = `<span style="color: #c62828;">Помилка: ${error.message}</span>`;
    } finally {
      verifyBtn.disabled = false;
      verifyBtn.textContent = "Перевірити підпис";
    }
  });

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result.split(",")[1];
        resolve(result);
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  function readFileAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    });
  }

  function downloadKeyFile(content, filename) {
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

  function downloadSignatureFile(content, filename) {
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
