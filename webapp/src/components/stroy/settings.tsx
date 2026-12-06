import { useState } from "react";
import { APP_VERSION } from "@/lib/stroy/types";
import { askNotifyPermission, registerNotifyWorker, systemNotify } from "@/lib/stroy/notify";
import { useMe, useStore } from "@/lib/stroy/store";
import { StaffList } from "@/components/stroy/staff";
import { Button, Card } from "@/components/stroy/ui";

type Phase = "idle" | "checking" | "done";

function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export function SettingsView() {
  const me = useMe();
  const systemNotif = useStore((s) => s.systemNotif);
  const setSystemNotif = useStore((s) => s.setSystemNotif);
  const signOut = useStore((s) => s.signOut);
  const removeUser = useStore((s) => s.removeUser);
  const [updatePhase, setUpdatePhase] = useState<Phase>("idle");
  const [updateText, setUpdateText] = useState("Нажмите кнопку — проверка всегда заканчивается, и на телефоне тоже.");
  const [canReload, setCanReload] = useState(false);
  const [linkPhase, setLinkPhase] = useState<Phase>("idle");
  const [linkText, setLinkText] = useState("Проверка не зависает: если сети нет, ответ придёт за несколько секунд.");
  const [perm, setPerm] = useState<string>(() =>
    typeof Notification === "undefined" ? "unsupported" : Notification.permission,
  );

  async function checkUpdates() {
    setUpdatePhase("checking");
    setCanReload(false);
    try {
      const text = await withTimeout(
        (async () => {
          let remote = APP_VERSION;
          const res = await fetch(`/version.json?ts=${Date.now()}`, { cache: "no-store" });
          if (res.ok) {
            const data = (await res.json()) as { version?: string };
            if (data.version) remote = data.version;
          }
          const reg = await navigator.serviceWorker?.getRegistration();
          await reg?.update();
          const waiting = Boolean(reg?.waiting);
          if (waiting || remote !== APP_VERSION) {
            setCanReload(true);
            return `Доступна версия ${remote}. Сейчас установлена ${APP_VERSION}.`;
          }
          return `Установлена последняя версия ${APP_VERSION}.`;
        })(),
        4000,
      );
      setUpdateText(text);
    } catch {
      setUpdateText(
        navigator.onLine
          ? `Проверка завершена. Версия ${APP_VERSION}.`
          : `Нет сети. На устройстве версия ${APP_VERSION}.`,
      );
    } finally {
      setUpdatePhase("done");
    }
  }

  function reloadApp() {
    const regPromise = navigator.serviceWorker?.getRegistration();
    void regPromise?.then((reg) => {
      reg?.waiting?.postMessage({ type: "SKIP_WAITING" });
    });
    window.location.reload();
  }

  async function checkLink() {
    setLinkPhase("checking");
    const started = performance.now();
    try {
      await withTimeout(fetch(`/version.json?ts=${Date.now()}`, { cache: "no-store" }), 3000);
      const ms = Math.max(1, Math.round(performance.now() - started));
      setLinkText(`Связь есть · ${ms} мс. Данные склада на этом устройстве.`);
    } catch {
      setLinkText("Связи нет или ответ слишком долгий. Склад, заявки и чаты остаются на устройстве.");
    } finally {
      setLinkPhase("done");
    }
  }

  async function enableLockScreen() {
    const next = await askNotifyPermission();
    setPerm(next);
    setSystemNotif(next === "granted");
    if (next === "granted") {
      await registerNotifyWorker();
      await systemNotify(
        "СтройУчёт",
        "Уведомления включены. Они приходят и на заблокированный экран.",
        "stroy-perm",
      );
    }
  }

  return (
    <div className="grid gap-4">
      <Card>
        <h2 className="text-lg font-bold">Обновления</h2>
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-muted">Версия</span>
          <span className="text-lg font-bold">v{APP_VERSION}</span>
        </div>
        <p className="mt-2 text-sm text-muted">Одна и та же версия на компьютере и на Android.</p>
        <Button className="mt-4 w-full" onClick={() => void checkUpdates()} disabled={updatePhase === "checking"}>
          {updatePhase === "checking" ? "Проверка…" : "Проверить обновления"}
        </Button>
        <p className="mt-3 text-sm" role="status">
          {updateText}
        </p>
        {canReload && (
          <Button className="mt-3 w-full" onClick={reloadApp}>
            Обновить сейчас
          </Button>
        )}
      </Card>

      <Card>
        <h2 className="text-lg font-bold">Уведомления</h2>
        <p className="mt-2 text-sm text-muted">
          Каждое действие — склад, инструмент, договор, заявка, чат — пишет уведомление. На Android оно
          видно на заблокированном экране, если разрешение выдано.
        </p>
        <p className="mt-2 text-sm">
          Разрешение: {perm === "granted" ? "включено" : perm === "denied" ? "запрещено в системе" : "ещё не спрошено"}
        </p>
        <Button className="mt-4 w-full" onClick={() => void enableLockScreen()}>
          {systemNotif && perm === "granted" ? "Уведомления включены" : "Включить на экран блокировки"}
        </Button>
        {perm === "denied" && (
          <p className="mt-3 text-sm text-muted">
            Откройте настройки сайта в Chrome и разрешите уведомления, затем вернитесь сюда.
          </p>
        )}
      </Card>

      <Card>
        <h2 className="text-lg font-bold">Связь</h2>
        <Button className="mt-4 w-full" variant="ghost" onClick={() => void checkLink()} disabled={linkPhase === "checking"}>
          {linkPhase === "checking" ? "Проверка…" : "Проверить связь"}
        </Button>
        <p className="mt-3 text-sm" role="status">
          {linkText}
        </p>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">Сотрудники</h2>
        <p className="mt-2 mb-3 text-sm text-muted">Удаление убирает человека из заявок и личных чатов.</p>
        <StaffList />
      </Card>

      <Card>
        <h2 className="text-lg font-bold">Аккаунт</h2>
        <p className="mt-2 text-sm text-muted">{me ? `${me.name} · ${me.role}` : "Никто не выбран"}</p>
        <Button className="mt-4 w-full" variant="danger" onClick={signOut}>
          Выйти из аккаунта
        </Button>
        {me && (
          <Button
            className="mt-3 w-full"
            variant="ghost"
            onClick={() => {
              if (window.confirm(`Удалить аккаунт «${me.name}» (${me.role})?`)) removeUser(me.id);
            }}
          >
            Удаление аккаунта
          </Button>
        )}
      </Card>
    </div>
  );
}
