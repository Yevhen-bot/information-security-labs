const API_URL = "http://localhost:5000/api/lab3";

document.addEventListener("DOMContentLoaded", function () {
  const cipherTab = document.getElementById("cipherTab");
  const decipherTab = document.getElementById("decipherTab");
  const cipherSection = document.getElementById("cipherSection");
  const decipherSection = document.getElementById("decipherSection");

  const cipherFileInput = document.getElementById("cipherFile");
  const cipherPassword = document.getElementById("cipherPassword");
  const cipherBtn = document.getElementById("cipherBtn");
  const cipherResult = document.getElementById("cipherResult");
  const cipherProgress = document.getElementById("cipherProgress");

  const decipherFileInput = document.getElementById("decipherFile");
  const decipherPassword = document.getElementById("decipherPassword");
  const decipherBtn = document.getElementById("decipherBtn");
  const decipherResult = document.getElementById("decipherResult");
  const decipherProgress = document.getElementById("decipherProgress");

  cipherTab.addEventListener("click", () => {
    cipherTab.classList.add("active");
    decipherTab.classList.remove("active");
    cipherSection.classList.add("active");
    decipherSection.classList.remove("active");
  });

  decipherTab.addEventListener("click", () => {
    decipherTab.classList.add("active");
    cipherTab.classList.remove("active");
    decipherSection.classList.add("active");
    cipherSection.classList.remove("active");
  });

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result.split(",")[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function downloadBase64File(base64, filename) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes]);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  cipherBtn.addEventListener("click", async () => {
    const file = cipherFileInput.files[0];
    const password = cipherPassword.value;

    if (!file) {
      cipherResult.innerHTML = '<span style="color: #c62828;">Будь ласка, оберіть файл</span>';
      return;
    }

    if (!password) {
      cipherResult.innerHTML = '<span style="color: #c62828;">Будь ласка, введіть пароль</span>';
      return;
    }

    cipherBtn.disabled = true;
    cipherBtn.textContent = "Шифрування...";
    cipherProgress.style.display = "block";
    cipherProgress.querySelector('.progress-bar').style.width = '30%';
    cipherResult.textContent = "";

    try {
      cipherProgress.querySelector('.progress-bar').style.width = '50%';
      const base64 = await fileToBase64(file);

      const response = await fetch(`${API_URL}/cipher`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          file: base64,
          password: password,
          filename: file.name
        })
      });

      cipherProgress.querySelector('.progress-bar').style.width = '80%';

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Помилка шифрування");
      }

      const data = await response.json();
      downloadBase64File(data.file, data.filename);

      cipherResult.innerHTML = '<span style="color: #2e7d32;">✓ Файл успішно зашифровано!</span>';
    } catch (error) {
      cipherResult.innerHTML = `<span style="color: #c62828;">Помилка: ${error.message}</span>`;
    } finally {
      cipherBtn.disabled = false;
      cipherBtn.textContent = "Зашифрувати";
      cipherProgress.style.display = "none";
      cipherProgress.querySelector('.progress-bar').style.width = '0';
    }
  });

  decipherBtn.addEventListener("click", async () => {
    const file = decipherFileInput.files[0];
    const password = decipherPassword.value;

    if (!file) {
      decipherResult.innerHTML = '<span style="color: #c62828;">Будь ласка, оберіть файл</span>';
      return;
    }

    if (!password) {
      decipherResult.innerHTML = '<span style="color: #c62828;">Будь ласка, введіть пароль</span>';
      return;
    }

    decipherBtn.disabled = true;
    decipherBtn.textContent = "Розшифрування...";
    decipherProgress.style.display = "block";
    decipherProgress.querySelector('.progress-bar').style.width = '30%';
    decipherResult.textContent = "";

    try {
      decipherProgress.querySelector('.progress-bar').style.width = '50%';
      const base64 = await fileToBase64(file);

      const response = await fetch(`${API_URL}/decipher`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          file: base64,
          password: password,
          filename: file.name
        })
      });

      decipherProgress.querySelector('.progress-bar').style.width = '80%';

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Помилка розшифрування");
      }

      const data = await response.json();
      downloadBase64File(data.file, data.filename);

      decipherResult.innerHTML = '<span style="color: #2e7d32;">✓ Файл успішно розшифровано!</span>';
    } catch (error) {
      decipherResult.innerHTML = `<span style="color: #c62828;">Помилка: ${error.message}</span>`;
    } finally {
      decipherBtn.disabled = false;
      decipherBtn.textContent = "Розшифрувати";
      decipherProgress.style.display = "none";
      decipherProgress.querySelector('.progress-bar').style.width = '0';
    }
  });
});