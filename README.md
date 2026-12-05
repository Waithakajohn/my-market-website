# My Market

My Market is a Kenyan ecommerce website with a customer storefront, product search and categories, a shopping cart, WhatsApp ordering, customer accounts, and an owner-only admin dashboard.

## Run locally

You need Node.js and npm.

```sh
npm install
cp .env.example .env
npm run dev
```

For a local copy to connect to the shop's Lovable Cloud data, fill in the four blank connection fields in `.env` using the connection values for your project. The `VITE_` pair is used by the browser; the unprefixed pair is used for server-rendered catalog data. The downloadable source intentionally does not include the connected project's URL or keys. Do not add private credentials to the source files or share your `.env` file.

New customer accounts do not automatically receive owner access. The admin dashboard remains restricted to accounts explicitly granted the owner role.

## Main commands

```sh
npm run dev
npm run build
npm test
```