export const fr: Record<string, string> = {
  // Navigation / Shell
  "nav.dashboard": "Accueil",
  "nav.transactions": "Transactions",
  "nav.budgets": "Budgets",
  "nav.planner": "Agenda",
  "nav.insights": "Analyses",
  "nav.settings": "Paramètres",
  "nav.signOut": "Se déconnecter",
  "nav.signedOut": "Déconnecté",
  "brand.tagline": "Ton argent. Ta journée. En ordre.",

  // Paramètres
  "settings.title": "Paramètres",
  "settings.description": "Gère ton profil, ta devise, ta langue et les données de ton compte.",
  "settings.displayName": "Nom affiché",
  "settings.displayNamePlaceholder": "Ton nom",
  "settings.currency": "Devise",
  "settings.language": "Langue",
  "settings.export": "Exporter mes données",
  "settings.exported": "Données exportées",
  "settings.delete": "Supprimer le compte",
  "settings.deleting": "Suppression…",
  "settings.deleted": "Compte supprimé",
  "settings.confirmTitle": "Tu es sûr·e ?",
  "settings.confirmDescription":
    "Ton compte et toutes tes données seront définitivement supprimés. Cette action est irréversible.",
  "settings.needHelp": "Besoin d'aide ?",
  "settings.saved": "Enregistré",
  "settings.languageToast": "Langue mise à jour — recharge pour voir Clario en {language}.",
  "settings.refresh": "Recharger",
  "settings.versionLine": "Clario v{version} · Mis à jour le {date}",

  // Tableau de bord
  "dashboard.greeting": "Ravi de te voir.",
  "dashboard.greetingNamed": "Ravi de te voir, {name}.",
  "dashboard.income": "Revenus",
  "dashboard.spent": "Dépenses",
  "dashboard.balance": "Solde",
  "dashboard.todaysTasks": "Tâches du jour",
  "dashboard.viewAll": "Tout voir",
  "dashboard.noTasks": "Aucune tâche aujourd'hui 🎉",
  "dashboard.spendingTrend": "Tendance des dépenses",
  "dashboard.byCategory": "Par catégorie",
  "dashboard.noDataYet": "Pas encore de données",
  "dashboard.noCategoryData": "Ajoute des transactions pour voir ta répartition par catégorie.",

  // Transactions
  "transactions.title": "Transactions",
  "transactions.subtitle":
    "Enregistre tes revenus et dépenses pour une vision honnête de ton argent.",
  "transactions.emptyIncome": "Pas encore de revenus",
  "transactions.emptyExpenses": "Pas encore de dépenses",
  "transactions.emptyHint": "Ajoute ta première entrée pour commencer à voir ton argent.",
  "transactions.addIncome": "Ajouter un revenu",
  "transactions.addExpense": "Ajouter une dépense",
  "transactions.exportCsv": "Exporter en CSV",
  "transactions.importStatement": "Importer un relevé",
  "transactions.previous": "Précédent",
  "transactions.next": "Suivant",

  // Import de relevé
  "import.title": "Vérifier le relevé",
  "import.description": "Vérifie les opérations détectées et corrige-les avant de les ajouter.",
  "import.pickFile": "Choisir un fichier",
  "import.reading": "Lecture du relevé sur cet appareil…",
  "import.rowCount": "Lignes trouvées",
  "import.selected": "Sélectionnées",
  "import.expenses": "Dépenses",
  "import.income": "Revenus",
  "import.selectionLimit": "Jusqu'à {count} opérations peuvent être importées à la fois.",
  "import.skipped": "{count} lignes vides ignorées",
  "import.selectValid": "Sélectionner les lignes valides",
  "import.deselectAll": "Tout désélectionner",
  "import.include": "Inclure",
  "import.date": "Date",
  "import.descriptionColumn": "Description",
  "import.type": "Type",
  "import.amount": "Montant",
  "import.category": "Catégorie",
  "import.importSelected": "Importer {count} sélectionnées",
  "import.success": "{count} transactions importées",
  "import.moreRows": "Il reste {count} lignes à vérifier ou importer.",
  "import.partial": "{count} lignes ont été importées avant l'échec d'un lot suivant. Vérifie les lignes restantes avant de réessayer.",
  "import.errorSave": "Impossible d'enregistrer les transactions. Ta vérification est toujours là ; réessaie.",
  "import.errorFileType": "Choisis un relevé CSV, TSV, texte ou PDF.",
  "import.errorFileSize": "Le fichier est trop volumineux. Choisis un fichier de moins de 15 Mo.",
  "import.errorEmpty": "Ce fichier semble vide.",
  "import.errorHeaders":
    "Colonnes de date et de montant introuvables. Choisis un relevé avec des en-têtes.",
  "import.errorTooManyRows":
    "Le fichier contient plus de 2 000 lignes. Divise-le en relevés plus petits.",
  "import.errorNoRows": "Aucune transaction trouvée sous les en-têtes de colonnes.",
  "import.errorCouldNotRead": "Impossible de lire ce fichier. Essaie un autre export bancaire.",
  "import.pdfScanHint":
    "Les PDF numérisés ne sont pas encore pris en charge. Exporte en CSV ou utilise un PDF avec texte.",
  "import.tryAnother": "Choisir un autre fichier",
  "import.dropTitle": "Dépose ton relevé pour commencer",
  "import.dropHint": "CSV, TSV ou PDF avec texte",

  // Budgets
  "budgets.title": "Budgets",
  "budgets.empty": "Pas encore de budgets",
  "budgets.edit": "Modifier",
  "budgets.delete": "Supprimer",

  // Agenda
  "planner.title": "Agenda",
  "planner.empty": "Rien de prévu",
  "planner.emptyHint": "Ajoute ta première tâche pour {date} et donne le ton de ta journée.",
  "planner.addTask": "Ajouter une tâche",

  // Analyses
  "insights.title": "Analyses IA",
  "insights.subtitle": "Clario lit ton mois et te dit ce qui compte vraiment.",
  "insights.quickTip": "Conseil rapide",
  "insights.refresh": "Actualiser",
  "insights.generateTitle": "Génère tes analyses",
  "insights.generateHint":
    "Clario analysera les revenus, dépenses et budgets du mois sélectionné et te donnera une lecture sereine de ta situation.",
  "insights.generate": "Générer les analyses",

  // Commun
  "common.save": "Enregistrer",
  "common.cancel": "Annuler",
  "common.saving": "Enregistrement…",

  // Lhana
  "nav.lhana": "Demander à Lhana",
  "lhana.title": "Demander à Lhana",
  "lhana.greeting": "Salut, moi c'est Lhana ✨",
  "lhana.intro":
    "Ta guide financière calme et sans jugement. Pose-moi tes questions sur ton mois et je t'expliquerai ce que ça veut dire — et quoi faire ensuite.",
  "lhana.readonlyNote": "Lhana explique et recommande — elle ne modifie jamais tes données.",
  "lhana.placeholder": "Pose une question sur ton argent…",
  "lhana.send": "Envoyer",
  "lhana.cancel": "Arrêter",
  "lhana.thinking": "Lhana réfléchit…",
  "lhana.error": "Lhana ne peut pas répondre pour le moment — réessaie dans un instant.",
  "lhana.limitQuota": "Tu as atteint la limite Lhana du jour. Elle se renouvelle demain !",
  "lhana.limitCooldown": "Lhana reprend son souffle — patiente un instant, s'il te plaît.",
  "lhana.promptSpending": "Où est parti mon argent ce mois-ci ?",
  "lhana.promptAfford": "Puis-je me permettre un achat de ₹5 000 ?",
  "lhana.promptMonth": "Comment se porte mon budget ?",
  "lhana.promptChange": "Qu'est-ce que je pourrais améliorer ?",
  "lhana.why": "Pourquoi ? Demande à Lhana",
  "lhana.askAbout": "Demande à Lhana à ce sujet",
  "lhana.stopped": "Arrêté — la réponse de Lhana a été annulée.",
  "lhana.degraded": "Je t'affiche tes chiffres sans le commentaire de Lhana pour l'instant.",
  "lhana.fallbackNoData":
    "Je ne vois encore aucun revenu, dépense ou budget pour ce mois. Ajoute quelques entrées et je commencerai à repérer des tendances.",
  "lhana.fallbackSummary":
    "En {month}, tu as reçu {income} et dépensé {spent}, il te reste {net}. Demande-moi une catégorie ou tes budgets pour plus de détails.",
  "lhana.card.income": "Revenus",
  "lhana.card.spent": "Dépensé",
  "lhana.card.netLeft": "Restant ce mois",
  "lhana.card.vsPrevious": "Dépenses vs mois dernier",
  "lhana.card.thisMonth": "Ce mois",
  "lhana.card.previousMonth": "Mois dernier",
  "lhana.card.recentActivity": "Activité récente",
  "lhana.card.purchase": "Achat",
  "lhana.card.leftAfter": "Restant après :",
  "lhana.card.used": "utilisé",

  // Apparence
  "theme.label": "Apparence",
  "theme.light": "Clair",
  "theme.dark": "Sombre",
  "theme.system": "Système",
};

export default fr;
