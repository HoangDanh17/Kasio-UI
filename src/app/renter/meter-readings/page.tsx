import { redirect } from 'next/navigation';

/** Chỉ số điện nước được nhập trong hóa đơn; trang quản lý riêng đã bỏ. */
export default function RenterMeterReadingsPage() {
  redirect('/renter/invoices');
}
