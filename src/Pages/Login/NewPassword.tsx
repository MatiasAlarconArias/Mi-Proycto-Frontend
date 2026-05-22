import { FormEvent, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import "./FormLogin.css";
import Logo from "../../img/logo.webp";

export default function NewPassword() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const passwordChecks = useMemo(
    () => ({
      minLength: password.length >= 8,
      hasLetter: /[a-zA-Z]/.test(password),
      hasNumber: /\d/.test(password),
      matches: password.length > 0 && password === confirmPassword,
    }),
    [confirmPassword, password],
  );

  const canSubmit =
    passwordChecks.minLength &&
    passwordChecks.hasLetter &&
    passwordChecks.hasNumber &&
    passwordChecks.matches;

  function clearMessages() {
    setError("");
    setNotice("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!password || !confirmPassword) {
      setError("Completa ambos campos.");
      return;
    }

    if (!passwordChecks.minLength || !passwordChecks.hasLetter || !passwordChecks.hasNumber) {
      setError("La contrasena debe cumplir los requisitos indicados.");
      return;
    }

    if (!passwordChecks.matches) {
      setError("Las contrasenas no coinciden.");
      return;
    }

    setNotice("Contrasena lista para actualizar en el siguiente paso.");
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
          Elige una contrasena segura para volver a ingresar a tu cuenta.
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
          <li className={passwordChecks.hasLetter ? "rule-ok" : ""}>Al menos una letra</li>
          <li className={passwordChecks.hasNumber ? "rule-ok" : ""}>Al menos un numero</li>
          <li className={passwordChecks.matches ? "rule-ok" : ""}>Ambas contrasenas coinciden</li>
        </ul>

        {error && <p className="login-error">{error}</p>}
        {notice && <p className="login-success">{notice}</p>}

        <button className="btn-login" type="submit" disabled={!canSubmit}>
          Cambiar contrasena
        </button>

        <div className="reset-code-actions">
          <Link to="/recuperar-contrasena/codigo" className="forgot-link">
            Volver al codigo
          </Link>
          <Link to="/" className="forgot-link">
            Ir al inicio
          </Link>
        </div>
      </form>
    </div>
  );
}
