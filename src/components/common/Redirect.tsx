"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** 旧URLから新しい場所へ転送する（静的サイトのためクライアント側で転送） */
export default function Redirect({ to }: { to: string }) {
  const router = useRouter();
  useEffect(() => {
    router.replace(to);
  }, [router, to]);
  return (
    <p className="px-6 pt-24 text-center text-sm text-[#6b5d54]">
      <Link href={to} className="underline">
        {to}
      </Link>
    </p>
  );
}
