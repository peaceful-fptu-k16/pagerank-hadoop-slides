# Kịch bản thuyết trình — Nhóm 2 (13 Slide · Bản Studio v3)

- **Đề tài:** So sánh ba cách triển khai PageRank trên Hadoop
- **Môn học:** Big Data · **Nhóm 2:** Nguyễn Thanh Bình, Hà Quốc Việt, Nguyễn Huy Quang · **GVHD:** Phan Duy Hùng
- **Phím tắt trình chiếu:** `→` / `Space` chuyển bước · `S` mở Speaker View (qua `open_slides.ps1`) · `N` bật/tắt lời thoại tại chỗ · `F` toàn màn hình.

---

## Phần 1 — Lý thuyết & Hạ tầng (Nguyễn Thanh Bình · ~3 phút 30 giây)
1. **Slide 1 (Trang bìa):** Giới thiệu Nhóm 2, GVHD Phan Duy Hùng và 3 công nghệ thực nghiệm trên Hadoop 3.4.2.
2. **Slide 2 (Câu hỏi & Đồ thị):** Mở bằng câu “Cùng một đồ thị, ba cách triển khai mất bao lâu?”, giới thiệu Stanford SNAP `email-Eu-core` (`1.005` nút, `25.571` cạnh, `137` nút cụt, `192.698 B`).
3. **Slide 3 (Lý thuyết PageRank — 3D duy nhất):** Trình bày công thức ($d = 0,85$, khởi tạo $1/N$, chia đều 137 nút cụt $D_t$). Bấm **Chạy 1 vòng** và **Phát sóng nút cụt** trên khung 3D để minh họa bảo toàn $\sum PR = 1$.
4. **Slide 4 (Một vòng MapReduce):** Bấm **Chạy luồng dữ liệu** để giải thích Map (phát `S` và `C`, 26.576 bản ghi), Shuffle (2 reducer), Reduce và vòng phản hồi `DanglingMass`.
5. **Slide 5 (Docker Desktop & Setup):** Chỉ 8 container đang chạy trong cửa sổ Docker Desktop, bấm chọn `namenode` / `resourcemanager` / `nodemanager1` để xem cổng và phân bổ RAM (`512 + 512 / 1.280 MB`).

## Phần 2 — Cơ chế & Demo tái hiện (Hà Quốc Việt · ~4 phút)
6. **Slide 6 (Demo HDFS):** Nhấn mạnh đây là **Tái hiện từ lượt chạy đã ghi (`email-eu-core-bench01`)**. **[Bấm 1]** `hdfs dfs -ls` (`192.698 byte`, repl 2). **[Bấm 2]** `hdfs fsck` (`Live_repl=2`, `HEALTHY`).
7. **Slide 7 (VS Code + YARN DAG):** Bấm 3 tab `mapper+reducer.py` (44 dòng), `PageRank.java` (90 dòng), `iterate.pig` (21 dòng) đối chiếu dòng tô vàng `DanglingMass` (Counter 2 job vs `GROUP ALL` 4 job).
8. **Slide 8 (Demo gửi job · PowerShell & YARN):** 4 nhịp bấm đồng bộ PowerShell, YARN ResourceManager và Gantt (`14:49 → 14:54`): Python `86,9 s` (2 job) → Java `59,0 s` (2 job) → Pig `135,6 s` (4 job). Bấm **Xem log thật** nếu cần đối chứng Counters.
9. **Slide 9 (Demo `timings.csv` & Biểu đồ chính):** *(Có thể gõ live `Import-Csv` trên PowerShell 30s)* → **[Bấm 1]** bảng `timings.csv` → **[Bấm 2]** biểu đồ thanh ngang bắt đầu từ 0 (`59,0 s`, `86,9 s`, `135,6 s`).

## Phần 3 — Phân tích, Kiểm chứng & Kết luận (Nguyễn Huy Quang · ~3 phút 30 giây)
10. **Slide 10 (Phân tích sâu):** Tách `MapReduceSeconds` vs `ClientSeconds` (`75,3 s`, `100,0 s`, `147,5 s`) và chỉ rõ từ Counters rằng số job + chi phí khởi tạo container chi phối trên tệp 192 KB.
11. **Slide 11 (Kiểm chứng thứ hạng):** Top 5 (`160 · 0,006817`, `62 · 0,005323`, `86 · 0,005315`, `5 · 0,005193`, `107 · 0,004994`), đủ 1.005 nút, tổng ≈ 1, sai số tối đa $< 6 \times 10^{-18}$ (Python `4,77e-18`, Java `5,20e-18`, Pig `3,47e-18`).
12. **Slide 12 (Bảng so sánh tổng hợp):** Chốt sự đánh đổi giữa tốc độ (Java), cân bằng (Python) và độ ngắn gọn ETL (Pig).
13. **Slide 13 (Kết luận & Chạy lại):** Chốt 3 ý chính, đường dẫn `BENCHMARK.md` / `README.md` và phép thử tiếp theo (lặp nhiều lượt, luân phiên thứ tự công cụ).
