// --- 1. Persiapan Data ---
const STORAGE_KEY = 'todo-premium-data';
let daftarTugas = [];
let filterAktif = 'aktif'; // Default sekarang 'aktif'

// --- 2. Fitur Local Storage ---
function simpanData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(daftarTugas));
    tampilkanTugas(); // Update tampilan setiap kali simpan
    updateStats();    // Update angka statistik
}

function ambilData() {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
        daftarTugas = JSON.parse(data);
    }
    tampilkanTugas();
    updateStats();
}

// --- 3. Fitur Utama ---
function tambahTugas() {
    const input = document.getElementById('input-tugas');
    const prioritas = document.getElementById('input-prioritas');

    const teks = input.value.trim();

    if (teks === '') {
        alert("Mohon isi nama tugas!");
        return;
    }

    const tugasBaru = {
        id: Date.now(),
        teks: teks,
        prioritas: prioritas.value, // Sedang, Rendah, Tinggi
        selesai: false,
        tanggalSelesai: null // Default null, diisi saat selesai
    };

    daftarTugas.push(tugasBaru);
    simpanData(); // Simpan otomatis

    input.value = ''; // Reset input
}

function hapusTugas(id) {
    if (confirm("Hapus tugas ini?")) {
        daftarTugas = daftarTugas.filter(t => t.id !== id);
        simpanData();
    }
}

function gantiStatus(id) {
    const tugas = daftarTugas.find(t => t.id === id);
    if (tugas) {
        tugas.selesai = !tugas.selesai;

        // Simpan tanggal saat tugas ditandai selesai
        if (tugas.selesai) {
            tugas.tanggalSelesai = new Date().toISOString();
        } else {
            tugas.tanggalSelesai = null; // Reset jika batal selesai
        }

        simpanData();
    }
}

function filterTugas(status) {
    filterAktif = status;

    // Update tampilan tombol tab
    // Class lama: .tab-btn -> Class baru: .tombol-tab
    document.querySelectorAll('.tombol-tab').forEach(btn => btn.classList.remove('aktif'));

    // Cari tombol yang diklik (Map manual agar akurat)
    const tabs = document.querySelectorAll('.tombol-tab');
    if (status === 'aktif') tabs[0].classList.add('aktif');
    if (status === 'selesai') tabs[1].classList.add('aktif');
    if (status === 'arsip') tabs[2].classList.add('aktif');

    tampilkanTugas();
}

// --- 4. Render ke Layar ---
function tampilkanTugas() {
    const container = document.getElementById('daftar-tugas');
    const pesanKosong = document.getElementById('pesan-kosong');

    container.innerHTML = '';

    // LOGIKA KHUSUS ARSIP
    if (filterAktif === 'arsip') {
        renderArsip(container, pesanKosong);
        return; // Keluar dari fungsi agar tidak lanjut ke logika biasa
    }

    // LOGIKA BIASA (Aktif/Selesai)
    let hasilFilter = [];
    if (filterAktif === 'aktif') {
        hasilFilter = daftarTugas.filter(t => !t.selesai);
    } else if (filterAktif === 'selesai') {
        hasilFilter = daftarTugas.filter(t => t.selesai);
    }

    // Tampilkan / Sembunyikan pesan kosong
    if (hasilFilter.length === 0) {
        pesanKosong.style.display = 'block';
        pesanKosong.querySelector('p').innerText = "Belum ada tugas di sini.";
    } else {
        pesanKosong.style.display = 'none';

        // Loop dan buat HTML
        hasilFilter.forEach(tugas => {
            renderTaskItem(container, tugas);
        });
    }
}

// Fungsi bantu Render satu item tugas
function renderTaskItem(container, tugas) {
    const item = document.createElement('div');
    // Class lama: task-item -> baru: item-tugas
    item.className = `item-tugas ${tugas.selesai ? 'selesai' : ''}`;

    const checkIcon = tugas.selesai ? '<i class="fa-solid fa-check"></i>' : '';

    // Class update: 
    // task-left -> tugas-kiri
    // check-circle -> lingkaran-cek
    // task-content -> konten-tugas
    // task-text -> teks-tugas
    // badge -> lencana
    // btn-delete -> tombol-hapus
    item.innerHTML = `
        <div class="tugas-kiri">
            <div class="lingkaran-cek" onclick="gantiStatus(${tugas.id})">
                ${checkIcon}
            </div>
            <div class="konten-tugas">
                <p class="teks-tugas">${tugas.teks}</p>
                <span class="lencana lencana-${tugas.prioritas}">${tugas.prioritas}</span>
            </div>
        </div>
        <button class="tombol-hapus" onclick="hapusTugas(${tugas.id})">
            <i class="fa-solid fa-trash"></i>
        </button>
    `;

    container.appendChild(item);
}


// --- 5. Logika Render Arsip (Dikelompokkan Tanggal) ---
function renderArsip(container, pesanKosong) {
    // 1. Ambil tugas selesai saja
    const tugasSelesai = daftarTugas.filter(t => t.selesai && t.tanggalSelesai);

    if (tugasSelesai.length === 0) {
        pesanKosong.style.display = 'block';
        pesanKosong.querySelector('p').innerText = "Belum ada arsip tugas yang selesai.";
        return;
    }

    pesanKosong.style.display = 'none';

    // 2. Urutkan dari yang paling baru selesai
    tugasSelesai.sort((a, b) => new Date(b.tanggalSelesai) - new Date(a.tanggalSelesai));

    // 3. Kelompokkan berdasarkan tanggal (String)
    const groups = {};
    tugasSelesai.forEach(tugas => {
        // Ubah ISO string jadi format enak dibaca (Contoh: Kamis, 29 Januari 2026)
        const dateObj = new Date(tugas.tanggalSelesai);
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        const dateKey = dateObj.toLocaleDateString('id-ID', options);

        if (!groups[dateKey]) {
            groups[dateKey] = [];
        }
        groups[dateKey].push(tugas);
    });

    // 4. Render per grup
    for (const [dateLabel, tasks] of Object.entries(groups)) {
        // Buat Header Tanggal
        const header = document.createElement('div');
        header.className = 'header-tanggal'; // Class baru
        header.innerText = dateLabel; // "Kamis, 29 Januari 2026"
        container.appendChild(header);

        // Render tugas di bawah tanggal tersebut
        tasks.forEach(tugas => {
            renderTaskItem(container, tugas);
        });
    }
}


function updateStats() {
    const total = daftarTugas.length;
    const selesai = daftarTugas.filter(t => t.selesai).length;
    const aktif = total - selesai;

    // Update Kartu Atas
    document.getElementById('total-tugas').innerText = total;
    document.getElementById('total-selesai').innerText = selesai;
    document.getElementById('total-aktif').innerText = aktif;

    // Update Angka di Tab Filter
    if (document.getElementById('count-aktif'))
        document.getElementById('count-aktif').innerText = aktif;
    if (document.getElementById('count-selesai'))
        document.getElementById('count-selesai').innerText = selesai;
}

// --- Jalankan Saat Awal ---
ambilData();

// Input Enter support
document.getElementById('input-tugas').addEventListener('keypress', function (e) {
    if (e.key === 'Enter') tambahTugas();
});
