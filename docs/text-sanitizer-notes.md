# Notes techniques – Sanitize

## Pourquoi cette fonction ?

Lors des premiers tests avec `pdf-parse`, plusieurs CV exportés depuis Canva et des scans OCR contenaient :
- des caractères **zéro-width** insérés entre chaque lettre ;
- des blocs `script/style` copiés depuis des modèles HTML ;
- des retours chariot Windows mélangés à des sauts de ligne Unix ;
- des extraits d'iframe (job boards) collés dans le champ description.

Tout cela perturbait la validation Zod côté serveur et générait des prompts inutilisables.

## Ce que fait `sanitizeInputText`

1. **Normalisation des retours à la ligne** (`\r\n` → `\n`) pour avoir un format uniforme.
2. **Filtrage agressif des caractères invisibles** (contrôle ASCII, zéro-width) afin d'éviter les tokens fantômes.
3. **Suppression des balises dangereuses** (`<script>`, `<style>`, `<iframe>`, etc.) et des commentaires HTML pour empêcher les injections.
4. **Nettoyage du bruit** : efface les répétitions extrêmes d'espaces et de sauts de ligne tout en conservant des paragraphes lisibles.
5. **Options modulables** :
   - `collapseWhitespace` pour les zones formulaire où l'on ne veut qu'une seule espace ;
   - `trim` désactivable pour garder des alignements manuels ;
   - `maxLength` pour tronquer proprement sans couper un mot.

La fonction renvoie toujours une `string`, quitte à être vide, ce qui simplifie la validation côté client.

## Détection des mutations

`hasFilteredContent` permet d'afficher un drapeau dans l'UI (ou des logs) si la version nettoyée diffère de l'original. C'est utile pour expliquer à l'utilisateur que son fichier contenait du contenu caché.

## Pistes d'amélioration

- Ajouter des règles spécifiques aux CV scannés (suppression d'artifacts d'OCR).
- Introduire une option de journalisation pour tracer les transformations appliquées.
- Mutualiser les motifs utilisés par la route `/api/parse/pdf` pour éviter les divergences.
