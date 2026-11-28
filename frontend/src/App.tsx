import { useEffect, useRef, useState } from "react";
import {
  Routes,
  Route,
  Navigate,
  NavLink,
  useLocation,
} from "react-router-dom";
import {
  Activity,
  LayoutDashboard,
  Factory,
  History,
  Bell,
  BarChart3,
  SlidersHorizontal,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Radio,
  Database,
} from "lucide-react";
import { Brand } from "./components/shared";
import { Login } from "./pages/Login";
import { Dashboard } from "./pages/Dashboard";
import { Machines } from "./pages/Machines";
import { History as EventHistory, Alerts, Reports } from "./pages/Records";
import { Simulator } from "./pages/Simulator";
import { Context } from "./services/context";
import { repository, localMode } from "./services/repository";
import { demoKey } from "./services/demo";
import { profileKey, profiles, routes, type User } from "./services/profile";
import { dateTime } from "./services/metrics";
import type { Plant, Command } from "./types";
const items = [
  { id: "dashboard", label: "Visão geral", icon: LayoutDashboard },
  { id: "monitoramento", label: "Monitoramento", icon: Activity },
  { id: "maquinas", label: "Máquinas", icon: Factory },
  { id: "eventos", label: "Histórico de eventos", icon: History },
  { id: "alertas", label: "Alertas", icon: Bell },
  { id: "relatorios", label: "Relatórios", icon: BarChart3 },
  { id: "simulador", label: "Simulador", icon: SlidersHorizontal },
];
const pages: Record<string, JSX.Element> = {
  dashboard: <Dashboard />,
  monitoramento: <Machines key="monitor" monitor />,
  maquinas: <Machines key="manage" />,
  eventos: <EventHistory />,
  alertas: <Alerts />,
  relatorios: <Reports />,
  simulador: <Simulator />,
};
function Session({ user, logout }: { user: User; logout: () => void }) {
  const [d, data] = useState<Plant | null>(null),
    [err, fail] = useState(""),
    [toast, notify] = useState(""),
    [menu, open] = useState(false);
  const alive = useRef(true),
    queue = useRef(Promise.resolve()),
    polling = useRef(false);
  const location = useLocation(),
    allowed = routes[user.role],
    active = location.pathname.split("/")[1];
  useEffect(() => {
    open(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => notify(""), 3800);
    return () => clearTimeout(t);
  }, [toast]);
  function run<T>(job: () => Promise<T>) {
    const task = queue.current.then(job);
    queue.current = task.then(
      () => {},
      () => {},
    );
    return task;
  }
  function poll() {
    if (polling.current) return;
    polling.current = true;
    void run(async () => {
      if (!alive.current) return;
      const p = await repository.read();
      if (alive.current) {
        data(p);
        fail("");
      }
    })
      .catch(() => {
        if (alive.current)
          fail(
            "Não foi possível carregar a planta. Verifique a conexão com a API ou o armazenamento da sessão.",
          );
      })
      .finally(() => {
        polling.current = false;
      });
  }
  useEffect(() => {
    alive.current = true;
    poll();
    const t = setInterval(poll, 1000);
    return () => {
      alive.current = false;
      clearInterval(t);
    };
  }, []);
  async function send(c: Command, message?: string) {
    try {
      await run(async () => {
        const p = await repository.send(c);
        if (alive.current) {
          data(p);
          fail("");
        }
      });
      if (message) notify(message);
      return true;
    } catch (e) {
      fail((e as Error).message);
      return false;
    }
  }
  const count =
    d?.alerts.filter((a) => a.resolved === null && !a.ack).length ?? 0;
  return (
    <div className="shell">
      {menu && (
        <button
          className="scrim"
          aria-label="Fechar navegação"
          onClick={() => open(false)}
        />
      )}
      <aside className={menu ? "expanded" : ""}>
        <Brand />
        <button
          className="mobile-close"
          aria-label="Fechar menu"
          onClick={() => open(false)}
        >
          <X />
        </button>
        <div className="nav-label">Espaço de trabalho</div>
        <nav>
          {items
            .filter((i) => allowed.includes(i.id))
            .map(({ id, label, icon: Icon }) => (
              <NavLink key={id} to={"/" + id}>
                <Icon size={18} />
                {label}
                {id === "alertas" && count > 0 && <em>{count}</em>}
              </NavLink>
            ))}
        </nav>
        <div className="side-foot">
          <Factory size={19} />
          <div>
            Planta demonstrativa<small>Vitau Automation</small>
          </div>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <button
            className="menu"
            aria-label="Abrir menu"
            onClick={() => open(true)}
          >
            <Menu size={21} />
          </button>
          <div className="crumb">
            Produção <ChevronRight size={13} />
            <b>{items.find((i) => i.id === active)?.label ?? "Planta"}</b>
          </div>
          <div className="topright">
            <span className="mode">
              {localMode ? <Database size={14} /> : <Radio size={14} />}{" "}
              {localMode ? "SQLite local" : "Modo demonstração"}
            </span>
            <span className="avatar">
              {user.email.slice(0, 2).toUpperCase()}
            </span>
            <div className="identity">
              <b>{profiles[user.role]}</b>
              <small>{user.email}</small>
            </div>
            <button aria-label="Sair" title="Sair" onClick={logout}>
              <LogOut size={16} />
            </button>
          </div>
        </header>
        <main className="content">
          {err && (
            <div className="error" role="alert">
              {err}{" "}
              <button
                onClick={() => {
                  fail("");
                  poll();
                }}
              >
                Tentar novamente
              </button>
            </div>
          )}
          {d ? (
            <Context.Provider value={{ d, user, send }}>
              <Routes>
                {allowed.map((p) => (
                  <Route key={p} path={"/" + p} element={pages[p]} />
                ))}
                <Route
                  path="*"
                  element={<Navigate replace to={"/" + allowed[0]} />}
                />
              </Routes>
              <footer className="page-foot">
                <span>IndusTrack Production</span>
                <span>Relógio simulado · {dateTime(d.sim.now)}</span>
              </footer>
            </Context.Provider>
          ) : (
            <div className="empty" role="status">
              Carregando planta…
            </div>
          )}
        </main>
      </div>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
export default function App() {
  const [user, set] = useState<User | null>(() => {
    try {
      const u = JSON.parse(sessionStorage.getItem(profileKey) ?? "null");
      return u && Object.hasOwn(profiles, u.role) && typeof u.email === "string"
        ? u
        : null;
    } catch {
      return null;
    }
  });
  if (!user)
    return (
      <Routes>
        <Route
          path="/login"
          element={
            <Login
              enter={(u) => {
                sessionStorage.setItem(profileKey, JSON.stringify(u));
                set(u);
              }}
            />
          }
        />
        <Route path="*" element={<Navigate replace to="/login" />} />
      </Routes>
    );
  return (
    <Session
      user={user}
      logout={() => {
        sessionStorage.removeItem(profileKey);
        sessionStorage.removeItem(demoKey);
        set(null);
      }}
    />
  );
}
