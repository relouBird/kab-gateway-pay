# Piste future — Checkout hébergé configurable

- **Statut :** idée à reprendre; non validée et hors périmètre du CDC-03.
- **Origine :** discussion du 2 décembre 2026.
- **Objectif :** conserver une vision produit pour un futur parcours où un client/marchand demande l'accès à une intégration, puis configure une page de paiement hébergée à son image.

## Vision exprimée

- Le client soumet une demande d'intégration; une équipe l'examine et l'approuve.
- Après approbation, une configuration obtient un slug public. La page de checkout résout ce slug pour récupérer le branding (couleurs, logo, paramètres de base) et les méthodes autorisées.
- Le payeur ouvre la page et règle le paiement sans que le marchand ait à intégrer lui-même l'API de paiement.
- Le catalogue actif fournit les méthodes sélectionnables. Les catégories souhaitées pour les visualiser sont **Mobile Money**, **Card** et **QR Code**.
- Le client souhaite également des webhooks configurables et que le modèle détermine où les fonds sont dirigés.

## Frontières à instruire — propositions, pas décisions

- **Cœur 2 / `customer-service` :** pourrait recevoir la demande et porter le dossier d'activation du client si cette demande relève de son cycle de vie. Le CDC-02 actuel porte sur des `CUSTOMER` particuliers; les clients entreprises et plusieurs utilisateurs par client sont hors périmètre. Il faut donc décider si le profil marchand est un nouveau type de client ou un nouveau domaine avant d'étendre ce service.
- **Cœur 3 / `partner-service` :** reste l'autorité des partenaires et de leurs méthodes/capacités; il ne porte ni le branding client, ni un slug de checkout, ni la destination des fonds.
- **Cœur 4 :** concerne les intégrations techniques avec les partenaires (endpoints, credentials et mappings). Un webhook du marchand vers KG Pay, un callback du partenaire vers KG Pay et une notification sortante de KG Pay vers le marchand sont trois flux différents.
- **Cœur 5 / paiement :** pourrait porter la configuration opérationnelle de checkout, le slug et la création d'une session/opération de paiement, en consommant le catalogue actif. À confirmer dans le CDC-05; aucun endpoint n'est défini ici.
- **Webhooks sortants :** le besoin de notifier le marchand des résultats de paiement est à cadrer avec les cœurs 5 et 12; URL, événements, signature, retries, idempotence et sécurité restent ouverts.
- **Destination des fonds :** ce n'est pas une option de thème de page. Elle dépend des contrats partenaires, du modèle de détention/règlement, des comptes et des bénéficiaires; elle doit être cadrée avec les cœurs financiers concernés et les décisions de conformité/réglementation.

## Taxonomie des méthodes

La future interface peut présenter les groupes demandés **Mobile Money**, **Card** et **QR Code**. À la modélisation, ne pas supposer que QR Code est un rail financier équivalent à Mobile Money ou Card : un QR Code peut être un mode de présentation d'une méthode sous-jacente. Le catalogue devrait pouvoir distinguer la famille de paiement et le mode de présentation; les valeurs exactes et l'appartenance multiple restent à confirmer à partir des offres réelles des partenaires.

## Décisions à prendre avant un CDC dédié

1. Le client qui demande le checkout est-il une entreprise/marchand distinct du `CUSTOMER` particulier actuel ?
2. Où se situe l'examen de la demande, qui l'approuve, et quelles preuves/conditions sont nécessaires ?
3. Le checkout autonome est-il créé depuis un back-office comme lien de paiement, ou existe-t-il une autre entrée sans API marchande ? Qui fixe montant, devise, bénéficiaire/référence et expiration ?
4. Quel domaine possède le profil, son slug, sa publication, sa révocation et ses configurations de méthodes ?
5. Quelle est la règle contractuelle et comptable pour la destination des fonds ?
6. Quelle taxonomie distingue familles, méthodes partenaires et modes de présentation, notamment QR Code ?
7. Quels webhooks sont requis : appels entrants partenaires, endpoints marchands, ou les deux ?

Cette note ne valide aucun nouveau rôle, statut, endpoint, flux financier ou accès API public. Elle sert de contexte lors du cadrage des CDC-02 (si le profil client change), CDC-04, CDC-05, CDC-06/07 et CDC-12.
