document.addEventListener('DOMContentLoaded', () => {
    const chatForm = document.getElementById('chat-form');
    const messageInput = document.getElementById('message-input');
    const chatMessages = document.getElementById('chat-messages');
    const chatWindow = document.getElementById('chat-window');

    // Fungsi untuk menambahkan pesan ke UI
    function addMessage(message, sender) {
        const messageElement = document.createElement('div');
        messageElement.classList.add('message', sender === 'user' ? 'user-message' : 'bot-message');
        messageElement.textContent = message;
        chatMessages.appendChild(messageElement);
        
        // Scroll ke pesan terbaru
        chatWindow.scrollTop = chatWindow.scrollHeight;
    }

    // Sambutan awal dari bot
    addMessage("Halo! Saya Prodi, asisten produktivitas Anda. Coba ketik 'help' untuk memulai.", 'bot');

    chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const messageText = messageInput.value.trim();
        if (messageText === '') return;

        // Tampilkan pesan pengguna
        addMessage(messageText, 'user');
        messageInput.value = '';

        // Kirim pesan ke backend dan dapatkan respons
        try {
            const response = await fetch('/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ message: messageText })
            });

            if (!response.ok) {
                throw new Error('Network response was not ok');
            }

            const data = await response.json();
            
            // Tampilkan respons bot
            addMessage(data.response, 'bot');

        } catch (error) {
            console.error('Error sending message:', error);
            addMessage('Maaf, terjadi kesalahan saat menghubungi server.', 'bot');
        }
    });
});
