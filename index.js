
import express from 'express';
import bodyParser from 'body-parser';
import fetch from 'node-fetch';
import https from 'https';

const app = express();
const port = 3000;

app.use(express.static('public'));
app.use(bodyParser.json());

// "Memory" sederhana untuk menyimpan data pengguna
let userData = {
    name: null,
    tasks: []
};

// Fungsi untuk mendapatkan kutipan motivasi dari API publik
async function getInspirationalQuote() {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 detik timeout

    // Buat agen untuk mengabaikan error sertifikat (HANYA untuk API publik non-sensitif ini)
    const agent = new https.Agent({
        rejectUnauthorized: false
    });

    try {
        const response = await fetch('https://api.quotable.io/random', { signal: controller.signal, agent });
        clearTimeout(timeoutId);

        if (!response.ok) {
            throw new Error(`API request failed with status ${response.status}`);
        }
        const data = await response.json();
        return `"${data.content}" - ${data.author}`;
    } catch (error) {
        clearTimeout(timeoutId);
        if (error.name === 'AbortError') {
            console.error('Error fetching quote: Request timed out');
            return "Maaf, sepertinya ada masalah jaringan saat mengambil kutipan. Coba lagi nanti.";
        }
        // Log error asli untuk debugging
        console.error('Error fetching quote:', error.message);
        // Tampilkan pesan yang lebih umum ke pengguna
        return "Maaf, saya sedang kesulitan mengambil kutipan motivasi saat ini. Mungkin coba lagi beberapa saat.";
    }
}

// Endpoint untuk chat
app.post('/chat', async (req, res) => {
    const userMessage = req.body.message.toLowerCase();
    let botResponse;

    if (userMessage.includes('help')) {
        botResponse = "Saya Prodi, asisten produktivitas Anda. \nAnda bisa: \n- Minta kutipan ('quote') \n- Beritahu nama ('nama saya [nama]') \n- Tambah tugas ('tambah tugas: [deskripsi]') \n- Lihat tugas ('apa saja tugasku?') \n- Hapus tugas ('hapus tugas [nomor]')";
    } else if (userMessage.startsWith('nama saya')) {
        const name = userMessage.substring(10).trim();
        userData.name = name.charAt(0).toUpperCase() + name.slice(1);
        botResponse = `Senang bertemu dengan Anda, ${userData.name}! Ada yang bisa saya bantu?`;
    } else if (userMessage.includes('halo') || userMessage.includes('hai')) {
        if (userData.name) {
            botResponse = `Halo, ${userData.name}! Bagaimana saya bisa membantu Anda hari ini?`;
        } else {
            botResponse = "Halo! Siapa nama Anda? (Contoh: 'nama saya Budi')";
        }
    } else if (userMessage.includes('qoute')) { // Penanganan typo
        botResponse = "Mungkin maksud Anda 'quote'? Jika ya, saya bisa carikan kutipan motivasi untuk Anda.";
    } else if (userMessage.includes('quote') || userMessage.includes('kutipan')) {
        botResponse = await getInspirationalQuote();
    } else if (userMessage.startsWith('tambah tugas:')) {
        const task = userMessage.substring(13).trim();
        if (task) {
            userData.tasks.push(task);
            botResponse = `Tugas ditambahkan: "${task}"`;
        } else {
            botResponse = "Silakan berikan deskripsi tugasnya. Contoh: 'tambah tugas: belajar javascript'";
        }
    } else if (userMessage === 'tambah tugas') { // Perintah tidak lengkap
        botResponse = "Tentu, tugas apa yang ingin Anda tambahkan? Gunakan format: 'tambah tugas: [deskripsi tugas]'";
    } else if (userMessage.includes('apa saja tugasku?') || userMessage.includes('lihat tugas')) {
        if (userData.tasks.length > 0) {
            const taskList = userData.tasks.map((task, index) => `${index + 1}. ${task}`).join('\n');
            botResponse = `Berikut adalah daftar tugas Anda:\n${taskList}`;
        } else {
            botResponse = "Anda belum memiliki tugas apa pun. Tambahkan satu dengan 'tambah tugas: [deskripsi]'.";
        }
    } else if (userMessage.startsWith('hapus tugas')) {
        const taskNumberStr = userMessage.replace('hapus tugas', '').trim();
        if (taskNumberStr === '') { // Perintah tidak lengkap
             botResponse = "Tentu, tugas nomor berapa yang ingin Anda hapus? Gunakan format: 'hapus tugas [nomor]'. Lihat daftar tugas dengan 'apa saja tugasku?'";
        } else {
            const taskNumber = parseInt(taskNumberStr, 10);
            if (!isNaN(taskNumber) && taskNumber > 0 && taskNumber <= userData.tasks.length) {
                const deletedTask = userData.tasks.splice(taskNumber - 1, 1);
                botResponse = `Tugas "${deletedTask}" telah dihapus.`;
            } else {
                botResponse = "Nomor tugas tidak valid. Ketik 'apa saja tugasku?' untuk melihat daftar tugas yang ada.";
            }
        }
    } else {
        // Respon default yang lebih baik
        botResponse = `Maaf, saya belum mengerti maksud Anda. Sebagai asisten produktivitas, saya bisa membantu Anda dengan tugas dan motivasi. Ketik 'help' untuk melihat daftar perintah.`;
    }

    res.json({ response: botResponse });
});

app.listen(port, () => {
    console.log(`Server berjalan di http://localhost:${port}`);
});
