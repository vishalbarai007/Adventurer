import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { CredentialResponse, GoogleLogin } from "@react-oauth/google";
import { googleOneTapLogin } from "@/services/authService";
import { useAuth } from "@/contexts/AuthContext";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { checkAuth } = useAuth();
  const [error, setError] = useState("");

  const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
    if (!credentialResponse.credential) {
      setError("Google sign-in did not return a credential.");
      return;
    }
    setError("");
    try {
      await googleOneTapLogin(credentialResponse.credential);
      await checkAuth();
      onClose();
      onSuccess?.();
    } catch (err: unknown) {
      console.error("Google login failed", err);
      setError(err instanceof Error ? err.message : "Google login failed. Please try again.");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Unlock Adventure</DialogTitle>
          <DialogDescription>
            Join our community to access exclusive features, book treks, and connect with fellow explorers.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <div role="alert" className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}
        <div className="flex flex-col items-center justify-center space-y-4 py-6">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => setError("Google sign-in failed. Please try again.")}
            useOneTap={true}
            theme="filled_black"
            shape="pill"
            size="large"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AuthModal;
