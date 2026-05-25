import { FormEvent, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import "./FormLogin.css";
import Logo from "../../img/logo.webp";

export default function NewPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const passwordChecks = useMemo(
    () => ({
      minLength: password.length >= 8,
      hasUppercase: /[A-Z]/.test(password),
      hasLowercase: /[a-z]/.test(password),
      hasNumber: /\d/.test(password),
      matches: password.length > 0 && password === confirmPassword,
    }),
    [confirmPassword, password],
  );

  const canSubmit =
    Boolean(token) &&
    passwordChecks.minLength &&
    passwordChecks.hasUppercase &&
    passwordChecks.hasLowercase &&
    passwordChecks.hasNumber &&
    passwordChecks.matches;

  function clearMessages() {
    setError("");
    setNotice("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!token) {
      setError("El enlace no tiene token o expiro.");
      return;
    }

    if (!password || !confirmPassword) {
      setError("Completa ambos campos.");
      return;
    }

    if (!passwordChecks.minLength || !passwordChecks.hasUppercase || !passwordChecks.hasLowercase || !passwordChecks.hasNumber) {
      setError("La contrasena debe cumplir los requisitos indicados.");
      return;
    }

    if (!passwordChecks.matches) {
      setError("Las contrasenas no coinciden.");
      return;
    }

    setLoading(true);
    setError("");
    setNotice("");

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/set-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword: password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "No se pudo actualizar la contrasena.");
        return;
      }

      setNotice(data.data?.message || "Contrasena actualizada correctamente.");
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");

      window.setTimeout(() => navigate("/", { replace: true }), 1200);
    } catch {
      setError("No se pudo conectar al servidor.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-root">
      <form className="login-card reset-code-card" onSubmit={handleSubmit}>
        <div className="logo-row">
          <img src={Logo} alt="SelfHR" className="login-logo" />
          <div className="logo-divider" />
          <span className="logo-label">Portal RRHH</span>
        </div>

        <h1>Crea una nueva contrasena</h1>
        <p className="login-subtitle">
          Elige una contrasena segura para ingresar a tu cuenta.
        </p>

        <div className="login-fields">
          <div className="login-field">
            <label htmlFor="new-password">Nueva contrasena</label>
            <input
              id="new-password"
              type={showPassword ? "text" : "password"}
              placeholder="Minimo 8 caracteres"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                clearMessages();
              }}
            />
          </div>

          <div className="login-field">
            <label htmlFor="confirm-password">Confirmar contrasena</label>
            <input
              id="confirm-password"
              type={showPassword ? "text" : "password"}
              placeholder="Repite tu contrasena"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                clearMessages();
              }}
            />
          </div>
        </div>

        <label className="remember-wrap password-visibility">
          <input
            type="checkbox"
            checked={showPassword}
            onChange={(event) => setShowPassword(event.target.checked)}
          />
          <span className="custom-check" />
          <span className="remember-label">Mostrar contrasena</span>
        </label>

        <ul className="password-rules" aria-label="Requisitos de contrasena">
          <li className={passwordChecks.minLength ? "rule-ok" : ""}>Minimo 8 caracteres</li>
          <li className={passwordChecks.hasUppercase ? "rule-ok" : ""}>Al menos una mayuscula</li>
          <li className={passwordChecks.hasLowercase ? "rule-ok" : ""}>Al menos una minuscula</li>
          <li className={passwordChecks.hasNumber ? "rule-ok" : ""}>Al menos un numero</li>
          <li className={passwordChecks.matches ? "rule-ok" : ""}>Ambas contrasenas coinciden</li>
        </ul>

        {!token && <p className="login-error">El enlace no tiene token o expiro.</p>}
        {error && <p className="login-error">{error}</p>}
        {notice && <p className="login-success">{notice}</p>}

        <button className="btn-login" type="submit" disabled={!canSubmit || loading}>
          {loading ? "Actualizando..." : "Cambiar contrasena"}
        </button>

        <div className="reset-code-actions">
          <Link to="/" className="forgot-link">
            Ir al inicio
          </Link>
        </div>
      </form>
    </div>
  );
}
