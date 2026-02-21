const API_URL = 'http://localhost:5000/api/lab1/generate';

let currentData = [];

async function generateSequence() {
    const amountInput = document.getElementById('amount');
    const resultData = document.getElementById('resultData');
    const piValue = document.getElementById('piValue');
    const errorDiv = document.getElementById('error');
    
    const amount = parseInt(amountInput.value);
    
    if (!amount || amount <= 0) {
        errorDiv.textContent = 'Будь ласка, введіть коректне число';
        return;
    }
    
    errorDiv.textContent = '';
    resultData.textContent = 'Генерація...';
    piValue.textContent = '';
    
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ amount })
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Помилка при генерації');
        }
        
        const data = await response.json();
        
        currentData = data.data;
        resultData.textContent = currentData.join(' ');
        piValue.textContent = `Число π: ${data.pi}`;
        
    } catch (error) {
        errorDiv.textContent = error.message;
        resultData.textContent = 'Помилка';
    }
}

function copyToClipboard() {
    if (currentData.length === 0) {
        alert('Немає даних для копіювання');
        return;
    }
    
    const text = currentData.join(' ');
    navigator.clipboard.writeText(text).then(() => {
        alert('Скопійовано в буфер обміну');
    }).catch(err => {
        alert('Помилка при копіюванні');
    });
}

document.getElementById('generateBtn').addEventListener('click', generateSequence);
document.getElementById('copyBtn').addEventListener('click', copyToClipboard);
