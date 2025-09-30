# Rate Limiting - CV Assist

## Vue d'ensemble

Le système de rate limiting de CV Assist limite l'utilisation de l'API d'analyse IA à **5 requêtes par semaine par adresse IP** pour respecter les contraintes du MVP.

## Configuration

### Limites actuelles
- **Maximum** : 5 analyses par semaine par IP
- **Fenêtre** : 7 jours (604 800 000 ms)
- **Stockage** : Mémoire (Map) - se réinitialise au redémarrage du serveur

### Headers de réponse
Chaque réponse API inclut les headers suivants :
- `X-RateLimit-Limit` : Limite maximale (5)
- `X-RateLimit-Remaining` : Nombre d'analyses restantes
- `X-RateLimit-Reset` : Timestamp de réinitialisation
- `Retry-After` : Secondes avant la prochaine tentative (si quota dépassé)

## Implémentation

### Fichiers concernés
- `src/lib/rate-limit.ts` - Logique principale du rate limiting
- `src/app/api/analyze-cv/route.ts` - Route protégée par rate limiting
- `src/lib/cv-api.ts` - Gestion des erreurs côté client
- `src/app/api/rate-limit-stats/route.ts` - Statistiques (admin)

### Détection d'IP
Le système détecte l'IP du client via plusieurs headers :
1. `cf-connecting-ip` (Cloudflare)
2. `x-real-ip` (Nginx)
3. `x-forwarded-for` (Proxy)
4. Fallback sur 'unknown' si aucune IP détectée

### Gestion des erreurs
- **Status 429** : Quota dépassé
- **Message** : "Quota dépassé. Limite de 5 analyses par semaine par IP."
- **Toast** : Affichage spécial avec durée prolongée (8s)

## Utilisation

### Côté client
```typescript
try {
  const result = await analyzeCV(cvText, jobDescription);
} catch (error) {
  if (error.message.includes('Quota dépassé')) {
    // Gestion spéciale du quota
  }
}
```

### Côté serveur
```typescript
import { withRateLimit } from '@/lib/rate-limit';

export const POST = withRateLimit(async (request) => {
  // Votre logique API ici
});
```

## Monitoring

### Statistiques disponibles
- Nombre total d'IPs enregistrées
- Nombre d'IPs actives (non expirées)
- Taille du store en mémoire

### Route admin
```
GET /api/rate-limit-stats
Headers: x-admin-key: YOUR_ADMIN_KEY
```

## Limitations actuelles

### Stockage en mémoire
- **Problème** : Perte des données au redémarrage du serveur
- **Solution future** : Migration vers Redis ou base de données

### Détection d'IP
- **Problème** : Peut ne pas fonctionner avec certains proxies
- **Solution** : Améliorer la détection d'IP

### Nettoyage automatique
- **Actuel** : Nettoyage aléatoire (10% de chance)
- **Amélioration** : Nettoyage programmé

## Évolutions futures

### Post-MVP
1. **Redis** : Stockage persistant des quotas
2. **Base de données** : Historique des utilisations
3. **Analytics** : Métriques détaillées
4. **Quotas flexibles** : Différents niveaux d'utilisation

### Configuration avancée
```typescript
const RATE_LIMIT_CONFIG = {
  maxRequests: process.env.RATE_LIMIT_MAX || 5,
  windowMs: process.env.RATE_LIMIT_WINDOW || 7 * 24 * 60 * 60 * 1000,
  message: process.env.RATE_LIMIT_MESSAGE || 'Quota dépassé',
};
```

## Tests

### Test manuel
1. Effectuer 5 analyses avec la même IP
2. Vérifier que la 6ème analyse retourne une erreur 429
3. Vérifier les headers de rate limiting
4. Attendre 7 jours ou redémarrer le serveur pour réinitialiser

### Test automatisé (à implémenter)
```typescript
describe('Rate Limiting', () => {
  it('should block after 5 requests', async () => {
    // Test de 6 requêtes consécutives
  });
  
  it('should reset after window expires', async () => {
    // Test de réinitialisation
  });
});
```

## Sécurité

### Protection contre l'abus
- Limitation par IP (pas d'authentification requise)
- Nettoyage automatique des entrées expirées
- Headers standards pour la compatibilité

### Limitations
- Pas de protection contre les IPs partagées
- Pas de whitelist/blacklist
- Pas de rate limiting par utilisateur

## Déploiement

### Variables d'environnement
```bash
# Optionnel - clé admin pour les statistiques
ADMIN_KEY=your-secret-admin-key

# Optionnel - configuration du rate limiting
RATE_LIMIT_MAX=5
RATE_LIMIT_WINDOW=604800000
```

### Vercel
Le rate limiting fonctionne automatiquement sur Vercel avec les headers de proxy appropriés.

