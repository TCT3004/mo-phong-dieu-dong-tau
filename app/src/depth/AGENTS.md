# app/src/depth — độ sâu

## Purpose

- Tra lớp đáy / độ sâu tại một điểm khi có nhiều tờ hải đồ chồng nhau

## Ownership

| File | Trách nhiệm |
|---|---|
| `provider.js` | `DepthProvider`: `ensure(bbox)` nạp lưới lớp + lưới z (mô hình độ sâu, nếu có) các tờ trong vùng, `sample(X, Y)` → `{ cls, rec, z }` (tờ chi tiết nhất có PLY chứa điểm; z nội suy song tuyến giữa tâm 4 ô, m, dương = cao hơn số 0 hải đồ; null khi tờ chưa đọc độ sâu), `rk` = 1 chỗ bờ đá, `lines(bb)` (đường bộ, kè trong hộp bao, chỗ chồng nhau lấy theo tờ đang dùng), `drop`, `forget`, `loadedSince`; `mergeLand` (tờ đã đọc độ sâu: đất / bãi / nước lấy theo lớp ô của mô hình), `patchOld` (mô hình `alg` < 7 chờ dựng lại: chỗ mô hình cho là đất mà màu hải đồ là nước thì lấy độ sâu ô bên cạnh) |

## Local Contracts

- Tọa độ vào là m Mercator WGS-84; lớp 0 đất, 1 bãi cạn hở, 2 nông, 3 nông vừa, 4 sâu; ngoài mọi tờ trả `rec = null`
- Có z thì `world.depthAt` = −z; không có thì đổi lớp → mét bằng `classDepth` của chính tờ đó
- Lưới nạp bất đồng bộ: trước khi nạp xong điểm đó coi như ngoài hải đồ; nơi gọi phải `ensure` trước vùng cần dùng

## Work Guidance

## Verification

## Child DOX Index

- Không có
