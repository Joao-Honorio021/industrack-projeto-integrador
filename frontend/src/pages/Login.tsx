import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  ChevronRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Radio,
} from "lucide-react";
import { identify, profiles, type User } from "../services/profile";
import { Brand } from "../components/shared";
import { PlantDrawing } from "../components/PlantDrawing";
import { Button } from "../components/ui/button";
export function Login({ enter }: { enter: (u: User) => void }) {
  const [email, setEmail] = useState("admin@industrack.demo"),
    [password, setPassword] = useState(""),
    [show, setShow] = useState(false),
    [error, setError] = useState("");
  function submit(e: FormEvent) {
    e.preventDefault();
    try {
      enter(identify(email, password));
    } catch (err) {
      setError((err as Error).message);
    }
  }
  return (
    <main className="login">
      <section className="login-visual">
        <Brand />
        <div className="login-intro">
          <div className="eyebrow">
            <Radio size={15} /> Monitoramento industrial
          </div>
          <h1>
            A produção em
            <br /> tempo real<span>.</span>
          </h1>
          <p>
            Acompanhe máquinas, identifique paradas e veja o impacto de cada
            evento na produção.
          </p>
        </div>
        <figure className="blueprint">
          <div className="drawing-label">
            <span>PLANTA INDUSTRIAL</span>
            <span>VISTA ISOMÉTRICA</span>
          </div>
          <PlantDrawing />
          <figcaption>
            <i /> 12 postos <span>/</span> 3 linhas <span>/</span> 3 setores
          </figcaption>
        </figure>
      </section>
      <section className="login-panel">
        <form onSubmit={submit}>
          <div className="eyebrow blue">Acesso demonstrativo</div>
          <h2>Entrar na plataforma</h2>
          <p>
            Escolha um perfil ou entre com o seu e-mail para explorar a planta
            simulada.
          </p>
          <label>
            E-mail
            <div className="input-icon">
              <Mail />
              <input
                type="email"
                autoComplete="off"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </label>
          <label>
            Senha de demonstração
            <div className="input-icon">
              <LockKeyhole />
              <input
                type={show ? "text" : "password"}
                placeholder="Digite qualquer senha"
                autoComplete="off"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                aria-label={show ? "Ocultar senha" : "Mostrar senha"}
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>
          <small>
            Use uma senha fictícia. Ela existe apenas para esta entrada.
          </small>
          {error && <p role="alert">{error}</p>}
          <Button variant="default" type="submit">
            Entrar <ArrowRight size={17} />
          </Button>
          <div className="profiles">
            <span>Perfis de exemplo</span>
            {(["admin", "gestor", "operador"] as const).map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={email === r + "@industrack.demo"}
                onClick={() => {
                  setEmail(r + "@industrack.demo");
                  setError("");
                }}
              >
                {profiles[r]}
                <ChevronRight size={13} />
              </button>
            ))}
          </div>
        </form>
      </section>
    </main>
  );
}
