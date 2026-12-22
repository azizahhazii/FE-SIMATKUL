import { AlertProvider } from "./context/AlertContext";
import { AuthProvider } from "./context/AuthContext";
import { AppRoutes } from "./routes";

function App() {
  return (
    <AlertProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </AlertProvider>
  );
}

export default App;
