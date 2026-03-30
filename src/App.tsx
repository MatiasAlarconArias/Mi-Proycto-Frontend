import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import FormLogin from "./Pages/Login/FormLogin";

function App() {
  return (
    <>
      <Router>
        <Routes>
          <Route path="/" element={<FormLogin />} />
        </Routes>
      </Router>
    </>
  );
}

export default App;
