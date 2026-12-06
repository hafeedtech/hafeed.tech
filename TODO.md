# TODO

- [ ] **Une fois le site en ligne :** tester une page avec l'outil de test des résultats enrichis de Google (<https://search.google.com/test/rich-results>) et sur <https://validator.schema.org>, puis déclarer `https://hafeed.tech/sitemap.xml` dans Google Search Console.
- [ ] **LinkedIn, GitHub, X et Bluesky :** renseigner les vrais liens dans `SOCIAL_LINKS` (`src/content.ts`). Ils serviront à relier le profil à l'activité dans le JSON-LD (`sameAs`) ; le lien X ajoute aussi `twitter:site` / `twitter:creator`.
  - Les 4 boutons du panneau Contact sont visibles même en TODO : à remplir **avant la mise en ligne** (les liens TODO sont déjà exclus du Markdown et du JSON-LD).
  - Bluesky : possibilité d'utiliser le domaine comme handle (`@hafeed.tech`), via un enregistrement DNS TXT `_atproto.hafeed.tech` ou un fichier `/.well-known/atproto-did`.
- [ ] **Articles :** relire et personnaliser les 3 articles, rédigés en ton nom (`src/articles/<slug>.fr.md` et `.en.md`) : ton, exemples vécus, avis personnels. Ajuster les dates de publication (`datePublished` dans `ARTICLES`, `src/content.ts`). Publier régulièrement de nouveaux articles reste le levier le plus fort, pour Google comme pour les IA.
