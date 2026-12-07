import { useAuthController } from "./controllers/useAuthController";
import { useChatController } from "./controllers/useChatController";
import ChatAppView from "./views/pages/ChatAppView";
import AuthPage from "./views/pages/AuthPage";

// MVC composition root: controllers own behavior and views only render controller state.
export default function App() {
  const authController = useAuthController();
  const chatController = useChatController();

  return authController.isAuthenticated ? (
    <ChatAppView controller={chatController} onLogout={authController.logout} />
  ) : (
    <AuthPage controller={authController} />
  );
}
