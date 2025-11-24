// app/layout.js
import '../styles/user.css';

export const metadata = {
  title: 'Gully26 - Future Gully Couture',
  description: 'Redefining Indian streetwear with a cyberpunk edge',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}