# Animation Engine

Proyek terbuka untuk membuat animasi pendek secara bertahap menggunakan Python, Pillow, FFmpeg, dan GitHub Actions.

## Kondisi awal

Versi pertama adalah prototipe visual tanpa suara. Satu adegan sederhana dirender menjadi dua format:
- Vertikal 9:16 untuk video pendek.
- Horizontal 16:9 untuk video reguler.

## Cara menjalankan lewat GitHub

1. Buka tab **Actions** pada repositori.
2. Pilih workflow **Render Animation Prototype**.
3. Tekan **Run workflow**.
4. Tunggu sampai proses selesai dengan status hijau.
5. Buka hasil proses tersebut dan unduh artifact bernama `animation-preview`.

Artifact berisi dua video MP4.

## Menjalankan di komputer

Python 3.11 atau lebih baru dan FFmpeg diperlukan.

```bash
pip install -r requirements.txt
python src/render.py --output-dir output
```

## Struktur proyek

- `src/render.py`: pembuat frame dan video.
- `requirements.txt`: dependensi Python.
- `.github/workflows/render.yml`: otomatisasi GitHub Actions.

## Batasan prototipe

Ini baru uji jalur produksi: gambar, gerakan kamera sederhana, dan ekspor video. Belum ada dialog, musik, efek suara, rig karakter, atau adegan kompleks.
