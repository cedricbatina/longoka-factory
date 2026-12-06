# Sources canoniques Longoka

Factory produit des dérivés pédagogiques et des packs. Il ne remplace pas la
base canonique servie par `longoka.com`.

## Synchroniser une leçon publiée

```powershell
node scripts/sync-longoka-production-lesson.mjs `
  --course 3 `
  --lesson 10 `
  --slug les-classes-nominales-du-kikongo
```

Le snapshot conserve la réponse de l'API publique de production, son URL et
son empreinte SHA-256. Le flux est strictement unidirectionnel :

`Longoka production → snapshot Factory en lecture seule → dérivés`

Un ancien pack Factory, un export local ou un fichier SQL ne doit jamais
écraser le contenu Longoka. Toute création de quiz, jeu, résumé, narration ou
publication issue du snapshot reste soumise à la revue éditoriale applicable.
