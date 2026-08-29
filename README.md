# EcomPfe - Plateforme e-commerce multi-role

Application e-commerce full-stack avec gestion multi-role (acheteur, vendeur, livreur, admin), paiements Stripe, gestion catalogue, commandes, promotions et avis. Le front est en React/Vite et le back en Node/Express avec MongoDB.

## Fonctionnalites principales

- Authentification JWT (cookies httpOnly), connexion classique et Google pour acheteurs
- Gestion des roles et approbation admin (vendeurs, livreurs)
- Catalogue produits avec recherche, suggestions, filtres, tags, images Cloudinary
- Panier, wishlist, commandes, suivi et statistiques vendeur
- Paiement Stripe (Payment Intents)
- Promotions et avis produits
- Internationalisation (i18n) et persistance Redux

## Stack technique

**Client**

- React 19, Vite 6
- Redux Toolkit + redux-persist
- Tailwind CSS + DaisyUI
- i18next, React Router, Axios, Stripe.js

**Server**

- Node.js + Express
- MongoDB + Mongoose
- JWT, bcrypt, cookie-parser
- Stripe, Cloudinary, Multer
- Nodemailer

## Architecture

```
client/   # Front-end React
server/   # API Express + MongoDB
```

## Demarrage rapide

### Prerequis

- Node.js 18+ (ou 20+ recommande)
- MongoDB local ou distant
- Comptes Stripe et Cloudinary (pour paiements et images)

### Installation

```bash
# Client
cd client
npm install

# Server
cd ../server
npm install
```

### Variables d'environnement

Creer un fichier `server/.env` :

```env
PORT=8000
DB=ecompfe
JWT_SECRET=change-me

# Email (Nodemailer)
EMAIL_USER=you@example.com
EMAIL_PASS=app-password
EMAIL_FROM=no-reply@example.com

# Stripe
STRIPE_SECRET_KEY=sk_test_...

# Cloudinary
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...

# Security (optionnel)
MAX_LOGIN_ATTEMPTS=3
LOCKOUT_DURATION_MS=120000
```

### Lancer le projet

```bash
# Server (port 8000 par defaut)
cd server
npm run start

# Client (port 5173 par defaut)
cd ../client
npm run dev
```

## Scripts utiles

**Client**

- `npm run dev` : demarrage Vite
- `npm run build` : build production
- `npm run preview` : preview build
- `npm run lint` : lint

**Server**

- `npm run start` : demarrage nodemon

## API (principaux endpoints)

Base URL par defaut: `http://localhost:8000`

### Auth & Users

- `POST /signup`, `POST /signin`, `POST /google`
- `POST /forgot-password`, `POST /reset-password/:token`, `POST /set-password`
- `PUT /user/:id`, `GET /user/:id`, `POST /signout`

### Produits

- `GET /api/products`, `GET /api/products/:id`
- `GET /api/products/search`, `GET /api/products/suggestions`
- `POST /api/products` (images Cloudinary)

### Panier / Wishlist / Commandes

- `POST /api/cart/add`, `GET /api/cart`, `DELETE /api/cart`
- `POST /api/wishlist/add`, `GET /api/wishlist`, `DELETE /api/wishlist`
- `POST /api/orders`, `GET /api/orders/user/:userId`

### Paiements

- `POST /api/payments/create-payment-intent`

### Autres

- `GET /api/categories`
- `GET /api/reviews/:productId/:sellerId`
- `POST /api/promotions`

## Internationalisation

Les traductions sont chargees depuis `client/public/locales/{lng}/translation.json`. Les langues disponibles par defaut: `ar`, `en`, `fr`.

## Notes

- Les images produits utilisent Cloudinary.
- Les documents vendeur/livreur (PDF) sont stockes localement dans `server/uploads/`.
- Un endpoint Metabase est present pour l'integration dashboard.

## Contribution

1. Creer une branche feature
2. Faire un PR clair avec description et captures si besoin

## Licence

Projet academique / interne. A adapter selon votre contexte.
