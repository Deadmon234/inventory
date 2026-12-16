import Image from "next/image";

export function NotificationLogo() {
  return (
    <Image
      className="notification-logo"
      src="/Logo PeeX Inventory moderne.png"
      width={48}
      height={32}
      alt=""
    />
  );
}
