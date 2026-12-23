# MediAssist AI — Frontend (`client`)

Modern healthcare SaaS frontend built with **React**, **Vite**, **JavaScript**, **Tailwind CSS v4**, **React Router**, and **Lucide React**.

> **Note:** This setup covers the frontend architecture, landing page, and auth UI shells only. Backend APIs, authentication logic, and AI integrations are not connected yet.

## Scripts

```bash
npm run dev      # Start local Vite development server
npm run build    # Create production build in dist/
npm run preview  # Preview the production build locally
npm run lint     # Run oxlint across src/
```

## Directory Structure

```text
src/
├── assets/              # Static images and media assets
├── components/
│   ├── common/          # Shared composed components (BrandLogo, SectionHeading)
│   ├── landing/         # Modular sections used on Home.jsx
│   ├── layout/          # Page chrome & shell (Navbar, Footer, MainLayout)
│   └── ui/              # Design-system primitives (Badge, Button, Card, Container, Input)
├── context/             # React Context providers (AppContext placeholder)
├── hooks/               # Custom React hooks (useScrolled, useAppContext)
├── pages/               # Route pages (Home, Login, Register, NotFound)
├── routes/              # React Router configuration (/, /login, /register, *)
├── services/            # Future backend / AI API client placeholder
├── utils/               # Pure helpers, constants, and static landing data
├── App.jsx
├── index.css
└── main.jsx
```
