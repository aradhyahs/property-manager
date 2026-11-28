import React, { useState } from 'react';
import { Share, Text, View } from 'react-native';
import { emptyLeague, useStore } from '../store';
import { C } from '../theme';
import type { LeagueData } from '../types';
import { Btn, Card, Confirm, Field, Header, Screen, Sheet, s } from '../ui';

export default function MoreScreen() {
  const store = useStore();
  const [name, setName] = useState(store.data.leagueName);
  const [season, setSeason] = useState(store.data.season);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [saved, setSaved] = useState(false);

  const doImport = () => {
    try {
      const parsed = JSON.parse(importText) as LeagueData;
      if (!Array.isArray(parsed.teams) || !Array.isArray(parsed.players) || !Array.isArray(parsed.matches)) {
        throw new Error('shape');
      }
      store.replaceAll(parsed);
      setName(parsed.leagueName ?? name);
      setSeason(parsed.season ?? season);
      setImportOpen(false);
      setImportText('');
      setImportError('');
    } catch {
      setImportError('That text is not an MPL backup. Paste the whole backup message, starting with {');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="League settings" />
      <Screen>
        <Card style={{ gap: 12 }}>
          <Field label="League name" value={name} onChangeText={(t) => { setName(t); setSaved(false); }} />
          <Field label="Season" value={season} onChangeText={(t) => { setSeason(t); setSaved(false); }} />
          <Btn
            label={saved ? 'Saved' : 'Save'}
            disabled={!name.trim()}
            onPress={() => {
              store.setLeague({ leagueName: name.trim(), season: season.trim() });
              setSaved(true);
            }}
          />
        </Card>
        <Text style={s.sectionTitle}>Backup & share data</Text>
        <Card style={{ gap: 10 }}>
          <Text style={s.muted}>
            All scores are saved on this phone. Send a backup to another scorer on WhatsApp, and they can
            import it to carry on with the same teams, players and matches.
          </Text>
          <Btn
            label="Send backup"
            kind="ghost"
            onPress={() => Share.share({ message: JSON.stringify(store.data) }).catch(() => {})}
          />
          <Btn label="Import backup" kind="ghost" onPress={() => setImportOpen(true)} />
        </Card>
        <Text style={s.sectionTitle}>Danger zone</Text>
        <Btn label="Start a new season (erase everything)" kind="danger" onPress={() => setConfirmReset(true)} />
        <Text style={[s.muted, { textAlign: 'center', fontSize: 12, marginTop: 12 }]}>
          {store.data.teams.length} teams · {store.data.players.length} players · {store.data.matches.length} matches
        </Text>
      </Screen>
      <Sheet visible={importOpen} onClose={() => setImportOpen(false)} title="Import backup">
        <Text style={s.muted}>This replaces everything on this phone with the backup.</Text>
        <Field
          label="Paste backup"
          value={importText}
          onChangeText={setImportText}
          multiline
          style={{ minHeight: 140, textAlignVertical: 'top' }}
          placeholder='{"leagueName": …'
        />
        {importError ? <Text style={{ color: C.red }}>{importError}</Text> : null}
        <Btn label="Import and replace" disabled={!importText.trim()} onPress={doImport} />
      </Sheet>
      <Confirm
        visible={confirmReset}
        title="Erase all league data?"
        body="Teams, players, matches and stats are deleted from this phone. Send a backup first if you want to keep them."
        confirmLabel="Erase"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          const fresh = { ...emptyLeague(), leagueName: store.data.leagueName };
          store.replaceAll(fresh);
          setSeason(fresh.season);
        }}
      />
    </View>
  );
}
