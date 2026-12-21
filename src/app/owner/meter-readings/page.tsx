import { redirect } from 'next/navigation';

/** Chỉ số điện nước được nhập trực tiếp trong form tạo hóa đơn. */
export default function OwnerMeterReadingsPage() {
  redirect('/owner/invoices');
}
