const API_URL = "http://localhost:5000/api/lab4";

document.addEventListener("DOMContentLoaded", function () {
  const tabs = document.querySelectorAll(".tab-btn");
  const tabContents = document.querySelectorAll(".tab-content");

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const targetId = tab.id.replace("Tab", "Section");
      tabs.forEach((t) => t.classList.remove("active"));
      tabContents.forEach((c) => c.classList.remove("active"));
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
            <strong>Ключі згенеровано та завантажено!</strong><br>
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

  const cipherFile = document.getElementById("cipherFile");
  const cipherPublicKey = document.getElementById("cipherPublicKey");
  const cipherBtn = document.getElementById("cipherBtn");
  const cipherResult = document.getElementById("cipherResult");

  cipherBtn.addEventListener("click", async () => {
    const file = cipherFile.files[0];
    const publicKeyFile = cipherPublicKey.files[0];

    if (!file) {
      alert("Будь ласка, оберіть файл");
      return;
    }

    try {
      cipherBtn.disabled = true;
      cipherBtn.textContent = "Шифрування...";

      const fileBase64 = await readFileAsBase64(file);
      let publicKey = null;

      if (publicKeyFile) {
        publicKey = await readFileAsText(publicKeyFile);
      }

      const response = await fetch(`${API_URL}/encrypt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          file: fileBase64,
          publicKey,
        }),
      });

      const data = await response.json();

      if (data.error) {
        cipherResult.innerHTML = `<span style="color: #c62828;">Помилка: ${data.error}</span>`;
      } else {
        cipherResult.innerHTML = `
          <div style="margin-bottom: 15px;">
            <strong>Файл зашифровано!</strong><br>
            <small>Розмір: ${formatBytes(data.encryptedData?.length || 0)}</small>
          </div>
          <button id="downloadEncryptedBtn" class="action-btn" style="margin-top: 15px;">Завантажити зашифрований файл</button>
        `;

        document
          .getElementById("downloadEncryptedBtn")
          .addEventListener("click", () => {
            downloadEncryptedFile(data, file.name);
          });
      }
    } catch (error) {
      cipherResult.innerHTML = `<span style="color: #c62828;">Помилка: ${error.message}</span>`;
    } finally {
      cipherBtn.disabled = false;
      cipherBtn.textContent = "Зашифрувати (RSA)";
    }
  });

  const decipherFile = document.getElementById("decipherFile");
  const decipherPrivateKey = document.getElementById("decipherPrivateKey");
  const decipherBtn = document.getElementById("decipherBtn");
  const decipherResult = document.getElementById("decipherResult");

  decipherBtn.addEventListener("click", async () => {
    const file = decipherFile.files[0];
    const privateKeyFile = decipherPrivateKey.files[0];

    if (!file) {
      alert("Будь ласка, оберіть файл");
      return;
    }

    try {
      decipherBtn.disabled = true;
      decipherBtn.textContent = "Розшифрування...";

      const fileText = await readFileAsText(file);
      let payload;

      try {
        payload = JSON.parse(fileText);
      } catch (e) {
        throw new Error("Невірний формат файлу. Очікується .rsa.json", {
          cause: e,
        });
      }

      if (!payload.encryptedData) {
        throw new Error("Неповний payload шифрування");
      }

      let privateKey = null;
      if (privateKeyFile) {
        privateKey = await readFileAsText(privateKeyFile);
      }

      const response = await fetch(`${API_URL}/decrypt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          encryptedData: payload.encryptedData,
          privateKey,
        }),
      });

      const data = await response.json();

      if (data.error) {
        decipherResult.innerHTML = `<span style="color: #c62828;">Помилка: ${data.error}</span>`;
      } else {
        decipherResult.innerHTML = `
          <div style="margin-bottom: 15px;">
            <strong>Файл розшифровано!</strong>
          </div>
          <button id="downloadDecryptedBtn" class="action-btn" style="margin-top: 15px;">Завантажити розшифрований файл</button>
        `;

        document
          .getElementById("downloadDecryptedBtn")
          .addEventListener("click", () => {
            downloadDecryptedFile(data.file, payload.originalName);
          });
      }
    } catch (error) {
      decipherResult.innerHTML = `<span style="color: #c62828;">Помилка: ${error.message}</span>`;
    } finally {
      decipherBtn.disabled = false;
      decipherBtn.textContent = "Розшифрувати (RSA)";
    }
  });

  const compareFile = document.getElementById("compareFile");
  const comparePassword = document.getElementById("comparePassword");
  const comparePublicKey = document.getElementById("comparePublicKey");
  const comparePrivateKey = document.getElementById("comparePrivateKey");
  const compareBtn = document.getElementById("compareBtn");
  const compareResult = document.getElementById("compareResult");

  compareBtn.addEventListener("click", async () => {
    const file = compareFile.files[0];
    const password = comparePassword.value;
    const publicKeyFile = comparePublicKey.files[0];
    const privateKeyFile = comparePrivateKey.files[0];

    if (!file) {
      alert("Будь ласка, оберіть файл");
      return;
    }

    if (!password) {
      alert("Будь ласка, введіть пароль RC5");
      return;
    }

    try {
      compareBtn.disabled = true;
      compareBtn.textContent = "Порівняння...";

      const fileBase64 = await readFileAsBase64(file);

      let publicKey = null;
      let privateKey = null;

      if (publicKeyFile) {
        publicKey = await readFileAsText(publicKeyFile);
      }
      if (privateKeyFile) {
        privateKey = await readFileAsText(privateKeyFile);
      }

      const response = await fetch(`${API_URL}/compare`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          file: fileBase64,
          password,
          publicKey,
          privateKey,
        }),
      });

      const data = await response.json();

      if (data.error) {
        compareResult.innerHTML = `<span style="color: #c62828;">Помилка: ${data.error}</span>`;
      } else if (data.results) {
        const r = data.results;
        const encFaster =
          parseFloat(r.rsaEncryptTime) < parseFloat(r.rc5EncryptTime)
            ? "RSA"
            : "RC5";
        const decFaster =
          parseFloat(r.rsaDecryptTime) < parseFloat(r.rc5DecryptTime)
            ? "RSA"
            : "RC5";

        compareResult.innerHTML = `
          <div style="padding: 20px; background: #f5f5f5; border-radius: 5px;">
            <h3>Результати порівняння</h3>
            <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
              <tr style="border-bottom: 1px solid #ddd; background: #e8f5e9;">
                <td style="padding: 10px;"><strong>Операція</strong></td>
                <td style="padding: 10px;"><strong>RSA (мс)</strong></td>
                <td style="padding: 10px;"><strong>RC5 (мс)</strong></td>
                <td style="padding: 10px;"><strong>Швидше</strong></td>
              </tr>
              <tr style="border-bottom: 1px solid #ddd;">
                <td style="padding: 10px;">Шифрування</td>
                <td style="padding: 10px;">${r.rsaEncryptTime}</td>
                <td style="padding: 10px;">${r.rc5EncryptTime}</td>
                <td style="padding: 10px; color: ${encFaster === "RSA" ? "green" : "blue"};"><strong>${encFaster}</strong></td>
              </tr>
              <tr style="border-bottom: 1px solid #ddd;">
                <td style="padding: 10px;">Розшифрування</td>
                <td style="padding: 10px;">${r.rsaDecryptTime}</td>
                <td style="padding: 10px;">${r.rc5DecryptTime}</td>
                <td style="padding: 10px; color: ${decFaster === "RSA" ? "green" : "blue"};"><strong>${decFaster}</strong></td>
              </tr>
            </table>
            <div style="margin-top: 15px; font-size: 12px; color: #666;">
              Розмір файлу: ${formatBytes(r.fileSize)}
            </div>
          </div>
        `;
      }
    } catch (error) {
      compareResult.innerHTML = `<span style="color: #c62828;">Помилка: ${error.message}</span>`;
    } finally {
      compareBtn.disabled = false;
      compareBtn.textContent = "Запустити порівняння";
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

  function downloadEncryptedFile(data, originalName) {
    const payload = {
      originalName: originalName,
      encryptedData: data.encryptedData,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `encrypted_${originalName}.rsa.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function downloadDecryptedFile(fileBase64, originalName) {
    const byteCharacters = atob(fileBase64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray]);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = originalName || "decrypted_file";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function formatBytes(bytes) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }
});
