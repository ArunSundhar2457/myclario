export const de: Record<string, string> = {
  // Navigation / Shell
  "nav.dashboard": "Start",
  "nav.transactions": "Transaktionen",
  "nav.budgets": "Budgets",
  "nav.planner": "Planer",
  "nav.insights": "Einblicke",
  "nav.settings": "Einstellungen",
  "nav.signOut": "Abmelden",
  "nav.signedOut": "Abgemeldet",
  "brand.tagline": "Dein Geld. Dein Tag. Geordnet.",

  // Einstellungen
  "settings.title": "Einstellungen",
  "settings.description": "Verwalte Profil, Währung, Sprache und Kontodaten.",
  "settings.displayName": "Anzeigename",
  "settings.displayNamePlaceholder": "Dein Name",
  "settings.currency": "Währung",
  "settings.language": "Sprache",
  "settings.export": "Meine Daten exportieren",
  "settings.exported": "Daten exportiert",
  "settings.delete": "Konto löschen",
  "settings.deleting": "Wird gelöscht…",
  "settings.deleted": "Konto gelöscht",
  "settings.confirmTitle": "Bist du sicher?",
  "settings.confirmDescription":
    "Dein Konto und alle Daten werden endgültig gelöscht. Das kann nicht rückgängig gemacht werden.",
  "settings.needHelp": "Brauchst du Hilfe?",
  "settings.saved": "Gespeichert",
  "settings.languageToast": "Sprache geändert — lade neu, um Clario auf {language} zu sehen.",
  "settings.refresh": "Neu laden",
  "settings.versionLine": "Clario v{version} · Aktualisiert {date}",

  // Dashboard
  "dashboard.greeting": "Schön, dich zu sehen.",
  "dashboard.greetingNamed": "Schön, dich zu sehen, {name}.",
  "dashboard.income": "Einnahmen",
  "dashboard.spent": "Ausgaben",
  "dashboard.balance": "Saldo",
  "dashboard.todaysTasks": "Heutige Aufgaben",
  "dashboard.viewAll": "Alle ansehen",
  "dashboard.noTasks": "Heute keine Aufgaben 🎉",
  "dashboard.spendingTrend": "Ausgabenverlauf",
  "dashboard.byCategory": "Nach Kategorie",
  "dashboard.noDataYet": "Noch keine Daten",
  "dashboard.noCategoryData": "Füge Transaktionen hinzu, um deinen Kategorienmix zu sehen.",

  // Transaktionen
  "transactions.title": "Transaktionen",
  "transactions.subtitle": "Erfasse Einnahmen und Ausgaben für ein ehrliches Bild deiner Finanzen.",
  "transactions.emptyIncome": "Noch keine Einnahmen",
  "transactions.emptyExpenses": "Noch keine Ausgaben",
  "transactions.emptyHint": "Füge den ersten Eintrag hinzu, um dein Bild aufzubauen.",
  "transactions.addIncome": "Einnahme hinzufügen",
  "transactions.addExpense": "Ausgabe hinzufügen",
  "transactions.exportCsv": "CSV exportieren",
  "transactions.importStatement": "Kontoauszug importieren",
  "transactions.previous": "Zurück",
  "transactions.next": "Weiter",

  // Kontoauszug-Import
  "import.title": "Kontoauszug prüfen",
  "import.description": "Prüfe die erkannten Einträge und korrigiere sie vor dem Hinzufügen.",
  "import.pickFile": "Datei auswählen",
  "import.reading": "Kontoauszug wird auf diesem Gerät gelesen…",
  "import.rowCount": "Gefundene Zeilen",
  "import.selected": "Ausgewählt",
  "import.expenses": "Ausgaben",
  "import.income": "Einnahmen",
  "import.selectionLimit": "Pro Import können bis zu {count} Einträge übernommen werden.",
  "import.skipped": "{count} leere Zeilen übersprungen",
  "import.selectValid": "Gültige Zeilen auswählen",
  "import.deselectAll": "Auswahl aufheben",
  "import.include": "Übernehmen",
  "import.date": "Datum",
  "import.descriptionColumn": "Beschreibung",
  "import.type": "Art",
  "import.amount": "Betrag",
  "import.category": "Kategorie",
  "import.importSelected": "{count} ausgewählte importieren",
  "import.success": "{count} Transaktionen importiert",
  "import.moreRows": "{count} Zeilen müssen noch geprüft oder importiert werden.",
  "import.partial": "{count} Zeilen wurden importiert, bevor ein späterer Stapel fehlschlug. Prüfe die übrigen Zeilen vor dem erneuten Versuch.",
  "import.errorSave": "Die Transaktionen konnten nicht gespeichert werden. Deine Prüfung ist noch da; versuche es erneut.",
  "import.errorFileType": "Wähle einen CSV-, TSV-, Text- oder PDF-Kontoauszug.",
  "import.errorFileSize": "Die Datei ist zu groß. Wähle eine Datei unter 15 MB.",
  "import.errorEmpty": "Diese Datei scheint leer zu sein.",
  "import.errorHeaders":
    "Spalten für Datum und Betrag wurden nicht gefunden. Verwende beschriftete Spalten.",
  "import.errorTooManyRows":
    "Die Datei enthält mehr als 2.000 Zeilen. Teile sie auf und versuche es erneut.",
  "import.errorNoRows": "Unter den Spaltenüberschriften wurden keine Transaktionen gefunden.",
  "import.errorCouldNotRead":
    "Die Datei konnte nicht gelesen werden. Exportiere den Kontoauszug erneut.",
  "import.pdfScanHint":
    "Gescannte PDFs werden noch nicht unterstützt. Exportiere CSV oder verwende ein textbasiertes PDF.",
  "import.tryAnother": "Andere Datei auswählen",
  "import.dropTitle": "Kontoauszug hier ablegen",
  "import.dropHint": "CSV, TSV oder textbasiertes PDF",

  // Budgets
  "budgets.title": "Budgets",
  "budgets.empty": "Noch keine Budgets",
  "budgets.edit": "Bearbeiten",
  "budgets.delete": "Löschen",

  // Planer
  "planner.title": "Planer",
  "planner.empty": "Noch nichts geplant",
  "planner.emptyHint": "Füge deine erste Aufgabe für {date} hinzu und gib dem Tag den Ton.",
  "planner.addTask": "Aufgabe hinzufügen",

  // Einblicke
  "insights.title": "KI-Einblicke",
  "insights.subtitle": "Clario liest deinen Monat und sagt dir, was wirklich zählt.",
  "insights.quickTip": "Kurzer Tipp",
  "insights.refresh": "Aktualisieren",
  "insights.generateTitle": "Einblicke erstellen",
  "insights.generateHint":
    "Clario analysiert Einnahmen, Ausgaben und Budgets des gewählten Monats und gibt dir eine ruhige Einschätzung.",
  "insights.generate": "Einblicke erstellen",

  // Allgemein
  "common.save": "Speichern",
  "common.cancel": "Abbrechen",
  "common.saving": "Speichern…",

  // Lhana
  "nav.lhana": "Frag Lhana",
  "lhana.title": "Frag Lhana",
  "lhana.greeting": "Hey, ich bin Lhana ✨",
  "lhana.intro":
    "Deine ruhige Geld-Begleiterin ohne Urteil. Frag mich alles zu deinem Monat – ich erkläre dir, was es bedeutet und was als Nächstes ansteht.",
  "lhana.readonlyNote": "Lhana erklärt und empfiehlt – sie verändert nie deine Einträge.",
  "lhana.placeholder": "Frag etwas zu deinem Geld…",
  "lhana.send": "Senden",
  "lhana.cancel": "Stoppen",
  "lhana.thinking": "Lhana denkt nach…",
  "lhana.error": "Lhana kann gerade nicht antworten – versuch es gleich nochmal.",
  "lhana.limitQuota": "Du hast das heutige Lhana-Limit erreicht. Morgen geht's wieder los!",
  "lhana.limitCooldown": "Lhana holt kurz Luft – warte bitte einen Moment.",
  "lhana.promptSpending": "Wohin ist mein Geld diesen Monat geflossen?",
  "lhana.promptAfford": "Kann ich mir einen Kauf über ₹5.000 leisten?",
  "lhana.promptMonth": "Wie steht es um mein Budget?",
  "lhana.promptChange": "Was könnte ich verbessern?",
  "lhana.why": "Warum? Frag Lhana",
  "lhana.askAbout": "Frag Lhana dazu",
  "lhana.stopped": "Gestoppt – Lhanas Antwort wurde abgebrochen.",
  "lhana.degraded": "Ich zeige dir gerade nur deine Zahlen, ohne Lhanas Kommentar.",
  "lhana.fallbackNoData":
    "Für diesen Monat sehe ich noch keine Einnahmen, Ausgaben oder Budgets. Trag ein paar Einträge ein, dann erkenne ich Muster für dich.",
  "lhana.fallbackSummary":
    "Im {month} hast du {income} eingenommen und {spent} ausgegeben – es bleiben {net}. Frag mich nach einer Kategorie oder deinen Budgets für mehr Details.",
  "lhana.card.income": "Einnahmen",
  "lhana.card.spent": "Ausgegeben",
  "lhana.card.netLeft": "Diesen Monat übrig",
  "lhana.card.vsPrevious": "Ausgaben vs. Vormonat",
  "lhana.card.thisMonth": "Dieser Monat",
  "lhana.card.previousMonth": "Vormonat",
  "lhana.card.recentActivity": "Letzte Bewegungen",
  "lhana.card.purchase": "Kauf",
  "lhana.card.leftAfter": "Danach übrig:",
  "lhana.card.used": "genutzt",

  // Erscheinungsbild
  "theme.label": "Erscheinungsbild",
  "theme.light": "Hell",
  "theme.dark": "Dunkel",
  "theme.system": "System",
};

export default de;
