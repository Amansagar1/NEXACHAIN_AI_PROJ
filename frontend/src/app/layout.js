import "./globals.css";
import { AuthProvider } from "../context/AuthContext";
import { Toaster } from "react-hot-toast";

export const metadata = {
  title: "Nexachain AI - Investment & Referral Platform",
  description: "Secure MERN Stack Investment and Referral Platform",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
          <Toaster 
            position="top-right"
            toastOptions={{
              className: 'bg-zinc-900/60 backdrop-blur-md text-zinc-50 border border-zinc-800/80 rounded-lg text-xs py-2 px-3 font-sans shadow-lg'
            }} 
          />
        </AuthProvider>
      </body>
    </html>
  );
}
