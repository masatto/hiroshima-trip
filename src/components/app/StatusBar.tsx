"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { applySwUpdate, SW_WAITING_EVENT } from "@/components/common/ServiceWorker";
import { useApp } from "@/i18n/app";
import { useOnline } from "@/lib/online";
import { IconOffline } from "./Icons";

/** オフライン表示と、新しい版がある時の「更新」 */
export default function StatusBar() {
  const { t } = useApp();
  const online = useOnline();
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    const on = () => setWaiting(true);
    window.addEventListener(SW_WAITING_EVENT, on);
    return () => window.removeEventListener(SW_WAITING_EVENT, on);
  }, []);

  return (
    <>
      {!online && (
        <div className="flex items-center justify-center gap-2 bg-ink-1 py-1.5 text-[11.5px] font-medium text-white" role="status" data-testid="offline-bar">
          <IconOffline className="h-3.5 w-3.5" />
          {t.offline.bar}
        </div>
      )}
      <AnimatePresence>
        {waiting && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed inset-x-0 bottom-[calc(8.5rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4"
            data-testid="update-toast"
          >
            <div className="flex items-center gap-3 rounded-full bg-ink-1 py-1.5 pl-4 pr-1.5 text-[12.5px] text-white shadow-lg">
              {t.offline.update}
              <button type="button" onClick={applySwUpdate} className="press rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-ink-1">
                {t.offline.reload}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
