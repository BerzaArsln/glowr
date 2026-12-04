import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Card, Screen, TopBar, styles as ui } from '@/components/ui';
import { authEnabled, backupNow, deleteAccount, fetchBackup, sendCode, signOut, useSession, verifyCode } from '@/lib/auth';
import { useStore } from '@/lib/store';
import { colors, fonts, radius } from '@/theme';

export default function Account() {
  const session = useSession();
  const { exportState, importState, resetAll } = useStore();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<'restore' | 'delete' | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  const ask = (what: 'restore' | 'delete') => {
    if (confirm === what) return true;
    setConfirm(what);
    setTimeout(() => setConfirm(null), 4000);
    return false;
  };

  if (!authEnabled) {
    return (
      <Screen edges={['top', 'bottom']}>
        <TopBar title="Hesap" fallback="/profile" />
        <View style={{ padding: 20 }}>
          <Text style={ui.body}>Hesap sistemi henüz bağlı değil. Veriler bu cihazda saklanıyor. Kurulum için README'deki "Hesap ve yedekleme" bölümüne bak.</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <TopBar title="Hesap" fallback="/profile" />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {session ? (
          <>
            <Card style={{ gap: 6 }}>
              <Text style={ui.muted}>Giriş yapılan hesap</Text>
              <Text style={s.email}>{session.user.email}</Text>
              <Text style={ui.muted}>Değişikliklerin otomatik olarak yedeklenir. Fotoğraflar yedeğe girmez, cihazında kalır.</Text>
            </Card>
            {msg && <Text style={s.msg}>{msg}</Text>}
            <Button
              label="Şimdi yedekle"
              loading={busy}
              onPress={() => run(async () => setMsg((await backupNow(exportState())) ? 'Yedeklendi.' : 'Yedekleme başarısız oldu.'))}
            />
            <Button
              label={confirm === 'restore' ? 'Bu cihazdaki veriler değişecek. Onayla' : 'Yedekten geri yükle'}
              variant="ghost"
              disabled={busy}
              onPress={() =>
                ask('restore') &&
                run(async () => {
                  const b = await fetchBackup();
                  if (!b) return setMsg('Bu hesapta yedek bulunamadı.');
                  importState(b.json);
                  setMsg(`${new Date(b.updatedAt).toLocaleString('tr-TR')} tarihli yedek geri yüklendi.`);
                })
              }
            />
            <Button label="Çıkış yap" variant="ghost" disabled={busy} onPress={() => run(signOut)} />
            <Button
              label={confirm === 'delete' ? 'Hesap ve yedek kalıcı silinecek. Onayla' : 'Hesabımı sil'}
              variant="ghost"
              disabled={busy}
              onPress={() =>
                ask('delete') &&
                run(async () => {
                  if (!(await deleteAccount())) return setMsg('Hesap silinemedi. Destek ile iletişime geç.');
                  await resetAll();
                  router.replace('/');
                })
              }
            />
          </>
        ) : (
          <>
            <Text style={ui.h1}>{sent ? 'Kodu gir' : 'Giriş yap'}</Text>
            <Text style={ui.body}>
              {sent ? `${email} adresine 6 haneli bir kod gönderdik.` : 'E-posta adresine bir giriş kodu göndereceğiz. Şifre gerekmez.'}
            </Text>
            {!sent ? (
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="ornek@eposta.com"
                placeholderTextColor={colors.faint}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                accessibilityLabel="E-posta"
                style={s.input}
              />
            ) : (
              <TextInput
                value={code}
                onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                placeholderTextColor={colors.faint}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                accessibilityLabel="Kod"
                style={[s.input, s.code]}
              />
            )}
            {msg && <Text style={s.msg}>{msg}</Text>}
            {!sent ? (
              <Button
                label="Kod gönder"
                loading={busy}
                disabled={!/^\S+@\S+\.\S+$/.test(email.trim())}
                onPress={() =>
                  run(async () => {
                    const err = await sendCode(email);
                    if (err) setMsg(err);
                    else setSent(true);
                  })
                }
              />
            ) : (
              <>
                <Button
                  label="Giriş yap"
                  loading={busy}
                  disabled={code.length !== 6}
                  onPress={() =>
                    run(async () => {
                      const err = await verifyCode(email, code);
                      if (err) setMsg(err);
                    })
                  }
                />
                <Button label="E-postayı değiştir" variant="ghost" onPress={() => (setSent(false), setCode(''))} />
              </>
            )}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  content: { padding: 20, gap: 14, paddingBottom: 40 },
  email: { fontFamily: fonts.bodyBold, fontSize: 17, color: colors.text },
  msg: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.flame },
  input: {
    height: 56,
    paddingHorizontal: 18,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  code: { fontFamily: fonts.display, fontSize: 26, letterSpacing: 10, textAlign: 'center' },
});
