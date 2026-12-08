# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js App Router + TypeScript + Tailwind CSS + GSAP (the stack pinned by BRD D-14), talking to the Kasio .NET API at `http://localhost:5080`. Dev server on `http://localhost:3000`; API base comes from `NEXT_PUBLIC_API_URL` in `.env`. Authenticated data is fetched client-side because the API issues JWTs held in browser storage.

## Users

- **Platform Admin** — nhân viên vận hành Kasio. Xem danh sách nhà trọ (kèm chủ sở hữu và trạng thái), tạo nhà trọ + cơ sở + tài khoản Owner trong một lần gửi, quản lý mẫu hợp đồng hệ thống (tạo/áp dụng/ngưng), xem và chỉnh permission override của tài khoản Platform Admin.
- **Owner (chủ trọ)** — chủ một nhà trọ. Xem tenant/cơ sở, tạo/sửa phòng, lập hợp đồng từ phòng Trống, gia hạn/chấm dứt/hủy hợp đồng, quản lý mẫu hợp đồng riêng, tạo tài khoản Manager/Renter, gán vai trò và chỉnh quyền từng nhân sự, khóa tài khoản.
- **Manager** — quản lý được giao, cùng phạm vi tenant với Owner nhưng theo permission: cơ sở/phòng/hợp đồng, không quản lý người dùng hay mẫu hợp đồng.
- **Renter (khách thuê)** — người đại diện trong hợp đồng. Mở link xác nhận từ email, tạo mật khẩu (hoặc dùng tài khoản hiện có), sau đó xem danh sách và chi tiết hợp đồng của chính mình trên mọi chủ trọ.

## Product Purpose

Bàn giao một nhà trọ cho chủ trọ mới trong một lần nhập liệu, rồi để chủ trọ vận hành vòng đời thuê cơ bản: cơ sở → phòng → hợp đồng → người thuê xác nhận. Thành công là admin không phải gọi hai API hay sửa DB, owner đăng nhập là thấy đúng dữ liệu tenant mình, và renter xác nhận được hợp đồng từ link email mà không cần hướng dẫn.

## Positioning

Onboarding một bước: tenant, cơ sở và tài khoản chủ trọ được tạo trong cùng một transaction. Admin và owner là hai mặt của cùng một mô hình dữ liệu; hợp đồng mẫu hệ thống và mẫu tenant dùng chung một pipeline snapshot khi lập hợp đồng.

## Operating Context

- Admin dùng trên laptop, trong giờ làm việc, nhập liệu từ thông tin chủ trọ cung cấp qua điện thoại/giấy.
- Owner chủ yếu xem trên desktop; tạo phòng và hợp đồng, theo dõi trạng thái chờ người thuê xác nhận.
- Renter mở link trên điện thoại (viewport 360 px); xác nhận bằng mật khẩu, sau đó xem hợp đồng.
- API dev chạy local; đăng nhập JWT, quyền đọc từ `/api/auth/me/permissions` mỗi lần tải.
- Dữ liệu nhạy cảm: email/số điện thoại/địa chỉ của nhân sự và người thuê. Mọi truy vấn đã được API lọc theo tenant.

## Capabilities and Constraints

Đã có API và UI: đăng nhập/refresh/logout; admin tạo nhà trọ + cơ sở + owner trong một POST, xem danh sách nhà trọ kèm trạng thái, quản lý mẫu hợp đồng hệ thống, xem/sửa override quyền Platform Admin; owner xem tenant/cơ sở, tạo/sửa phòng, tạo/gia hạn/chấm dứt/hủy hợp đồng, quản lý mẫu hợp đồng tenant, tạo/khóa nhân sự, gán vai trò, xem/sửa quyền từng nhân sự; renter xác nhận hợp đồng qua link công khai và xem hợp đồng của mình.

Đã có UI cho hóa đơn/thanh toán (lọc kỳ, phòng, chi tiết khoản phí, ảnh minh chứng chuyển khoản), ticket có trao đổi hai chiều, ảnh hiện trạng phòng/vật dụng, lọc/tìm kiếm mẫu hợp đồng và ma trận quyền thu gọn theo nhóm.

Ràng buộc kỹ thuật: đăng nhập giới hạn 5 lần/phút/IP; access token ngắn hạn + refresh; CORS chỉ mở origin dev; ngày sinh gửi dạng UTC ISO; số điện thoại 10–12 chữ số; ngày đến hạn 1–28; phòng chỉ chuyển trạng thái theo bảng transition của API.

## Brand Commitments

Tên sản phẩm: Kasio. Không có logo hay bộ nhận diện đã chốt; không được tự tạo tuyên bố về khách hàng, quy mô, giải thưởng.

## Evidence on Hand

Hợp đồng API thật trong `Kasio-API/Kasio-API/src/Kasio.Contracts`. Tài khoản dev: `admin@gmail.com` / `admin`; owner mẫu `owner.ui@example.com` / `Secret123` (tenant "Nha tro Demo UI"). Không có ảnh, testimonial, số liệu thị trường — không được bịa.

## Product Principles

1. Một thao tác, một kết quả rõ ràng: form onboarding trả về đúng ba id và trạng thái đã gắn owner.
2. Trạng thái dữ liệu thật thay vì trang trí: bảng, id, thời điểm tạo, trạng thái khóa tài khoản.
3. Không vượt quyền: UI chỉ hiện hành động mà permission hiện tại cho phép; API vẫn là nơi quyết định.
4. Lỗi nói được cách sửa: email trùng, thiếu trường, mất phiên đăng nhập đều có thông điệp cụ thể.
