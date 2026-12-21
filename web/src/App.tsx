import { useEffect } from "react";
import { useAuthController } from "./controllers/useAuthController";
import { useChatController } from "./controllers/useChatController";
import ChatAppView from "./views/pages/ChatAppView";
import AuthPage from "./views/pages/AuthPage";
import SyncingPage from "./views/pages/SyncingPage";

// MVC composition root: controllers own behavior and views only render controller state.
export default function App() {
  const authController = useAuthController();
  const chatController = useChatController(authController.session);

  useEffect(() => {
    if (authController.isAuthenticated) {
      chatController.setActiveTab("chats");
      chatController.setMobileChatOpen(false);
    }
  }, [authController.isAuthenticated]);

  return authController.isSyncing ? (
    <SyncingPage progress={authController.syncProgress} label={authController.syncLabel} />
  ) : authController.isAuthenticated ? (
    <ChatAppView controller={chatController} session={authController.session!} onLogout={authController.logout} />
  ) : (
    <AuthPage controller={authController} />
  );
}
