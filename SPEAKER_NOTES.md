# Kịch bản thuyết trình — Nhóm 2 (15 Slide · Bản v5)

- **Đề tài:** So sánh ba cách triển khai PageRank trên Hadoop
- **Môn học:** Big Data · **Nhóm 2:** Nguyễn Thanh Bình, Hà Quốc Việt, Nguyễn Huy Quang · **GVHD:** Phan Duy Hùng
- **Phím tắt trình chiếu:** `→` / `Space` chuyển bước · `S` Speaker View · `N` bật/tắt lời thoại · `F` toàn màn hình.

---

## Phần 1 — Lý thuyết & Thiết kế (Nguyễn Thanh Bình · ~4 phút 30 giây)
1. **Slide 1 · Trang bìa:** Giới thiệu Nhóm 2, GVHD Phan Duy Hùng và 3 cách triển khai trên Hadoop 3.4.2.
2. **Slide 2 · Đặt vấn đề & Graph:** Câu hỏi thực nghiệm và đặc trưng Stanford SNAP `email-Eu-core` (`1.005` node, `25.571` edges, `137` dead node, `192.698 B`).
3. **Slide 3 · Lý thuyết PageRank & Mô phỏng 3D:** Phiếu bầu có trọng số, Random Surfer ($d = 0,85$), hoàn trả 137 dead node và bấm **Chạy 1 iteration** trên mô phỏng 3D.
4. **Slide 4 · Tính tay trên `small_graph.txt`:** Bấm `→` qua Iter 0 (`0,200`) → Iter 1 (`D₀ = 0,40`, `base₁ = 0,098`, `C = 0,353`, `E = 0,098`) → Iter 2 (`C = 0,311095`, `A = D = 0,227795`, `B = 0,155545`, `E = 0,077770`, tổng đúng `1,000000`).
5. **Slide 5 · Một iteration MapReduce:** Bấm `→` (hoặc click trực tiếp lên từng khối SVG 1 → 4) để giải thích Map (26.576 records), Shuffle (~860 KB), Reduce và feedback loop `DanglingMass`.
6. **Slide 6 · Ba cách triển khai (VS Code & DAG YARN):** Bấm 3 tab `mapper+reducer.py` (44 LOC), `PageRank.java` (90 LOC), `iterate.pig` (21 LOC) để giải thích trước vì sao Python/Java chạy 2 job còn Pig chạy 4 job nối tiếp *(không lộ trước số giây)*.

## Phần 2 — Hạ tầng & Chuỗi Demo thực tế (Hà Quốc Việt · ~4 phút 30 giây)
7. **Slide 7 · Cụm Hadoop 3.4.2 trên Docker Desktop:** 8 container đang chạy (`compose.yaml`, `hadoop.env`, RAM `512 + 512 / 1.280 MB`).
8. **Slide 8 · Demo 1 · Dữ liệu vào HDFS:** Lưu ý **Tái hiện từ lượt chạy đã ghi**. Bấm `→` để terminal tự gõ lệnh thật tại `PS E:\PageRank-BigData>` → `hdfs dfs -ls` (`192.698 B`, repl 2) → `hdfs fsck` (`Live_repl=2`, `HEALTHY`).
9. **Slide 9 · Demo 2 · Chuyển hóa Input → Output (4 cột đặt cạnh nhau):** Bấm `→` (hoặc click từng cột) theo dõi 3 node thật (`0`, dead node `78`, Hub `160`) từ Edge List → `initial.tsv` → Map/Shuffle trung gian (`S`/`C` + `DanglingMass`) → `iter-002/part-0000*` *(không lộ trước số giây)*.
10. **Slide 10 · Demo 3 · Chạy `benchmark.ps1`:** 4 nhịp bấm gõ lệnh thật + streaming từng mốc log (`map 0% → 50% → 100% → reduce 100%`) đồng bộ trực tiếp với thanh tiến trình YARN, chấm trạng thái trên thanh tiêu đề & biểu đồ Gantt (`14:49 → 14:54`).
11. **Slide 11 · Demo 4 · Đọc `timings.csv` & Biểu đồ chính:** Gõ `Import-Csv` → đổ bảng 3 dòng → hiện biểu đồ thanh ngang bắt đầu từ 0 (`59,0 s`, `86,9 s`, `135,6 s`).

## Phần 3 — Phân tích, Kiểm chứng & Kết luận (Nguyễn Huy Quang · ~3 phút 30 giây)
12. **Slide 12 · Phân tích sâu:** `MapReduceSeconds` vs `ClientSeconds` (`75,3 s`, `100,0 s`, `147,5 s`) và bằng chứng Counters thật.
13. **Slide 13 · Kiểm chứng Top 5:** `160 · 0,006817` (334 out-edges, trung tâm uy tín), `62 · 0,005323`, `86 · 0,005315`, `5 · 0,005193`, `107 · 0,004994`; đủ 1.005 node, tổng ≈ 1, sai số tối đa $< 6 \times 10^{-18}$ (`4,77e-18`, `5,20e-18`, `3,47e-18`).
14. **Slide 14 · Bảng so sánh tổng hợp:** So sánh toàn diện và tiêu chí chọn công cụ.
15. **Slide 15 · Kết luận & Cách chạy lại:** 3 ý chốt, `BENCHMARK.md` / `README.md`, lệnh tái lập tại `PS E:\PageRank-BigData>`.
