import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { IconLock, IconSend, IconSparkle, IconTrash } from '@/components/icons';
import { Chip, Screen, styles as ui } from '@/components/ui';
import { askCoach, COACH_ERRORS, coachSuggestions } from '@/lib/coach';
import { useStore } from '@/lib/store';
import type { ChatMessage } from '@/lib/types';
import { colors, fonts, radius } from '@/theme';

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

function Bubble({ role, text }: { role: ChatMessage['role']; text: string }) {
  const mine = role === 'user';
  return (
    <View style={[s.bubble, mine ? s.mine : s.theirs]}>
      <Text selectable style={[s.bubbleText, mine && { color: colors.onPrimary }]}>
        {text}
      </Text>
    </View>
  );
}

export default function Coach() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  const { chat, addChat, clearChat, coachLeft, spendCoachCredit, isPro, profile, latest } = useStore();
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const busy = streaming !== null;

  // Başka ekrandan "Koça sor" ile gelindiyse soruyu kutuya yaz.
  useEffect(() => {
    if (q) setInput(q);
  }, [q]);

  useEffect(() => {
    const t = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [chat.length, streaming]);

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || busy) return;
    if (coachLeft <= 0) {
      router.push('/paywall');
      return;
    }
    setError(null);
    const msg: ChatMessage = { id: newId(), role: 'user', text, at: new Date().toISOString() };
    addChat(msg);
    spendCoachCredit();
    setInput('');
    setStreaming('');
    const res = await askCoach([...chat, msg], { profile, analysis: latest?.analysis }, (full) => setStreaming(full));
    setStreaming(null);
    if (res.ok && res.text) addChat({ id: newId(), role: 'assistant', text: res.text, at: new Date().toISOString() });
    else setError(res.ok ? COACH_ERRORS.network : COACH_ERRORS[res.error]);
  };

  const onClear = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 3000);
      return;
    }
    clearChat();
    setConfirmClear(false);
  };

  const intro = latest
    ? `Merhaba! Ben Glowr Koç. Genel puanın ${latest.analysis.overall}, potansiyelin ${latest.analysis.potential}. Cilt, saç, sakal, duruş, uyku ya da stil hakkında ne istersen sorabilirsin.`
    : 'Merhaba! Ben Glowr Koç. Cilt, saç, sakal, duruş, uyku ya da stil hakkında ne istersen sorabilirsin. Önce bir tarama yaparsan cevaplarımı sana göre kişiselleştiririm.';

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.header}>
          <View style={s.avatar}>
            <IconSparkle size={20} color={colors.onPrimary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.title}>Glowr Koç</Text>
            <Text style={ui.muted}>{isPro ? 'Pro · sınırsıza yakın' : `Bugün ${coachLeft} ücretsiz mesaj`}</Text>
          </View>
          {chat.length > 0 && (
            <Pressable accessibilityRole="button" accessibilityLabel="Sohbeti temizle" onPress={onClear} style={s.clear}>
              {confirmClear ? <Text style={s.clearText}>Emin misin?</Text> : <IconTrash size={18} color={colors.muted} />}
            </Pressable>
          )}
        </View>

        <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={s.list} keyboardShouldPersistTaps="handled">
          <Bubble role="assistant" text={intro} />
          {chat.map((m) => (
            <Bubble key={m.id} role={m.role} text={m.text} />
          ))}
          {busy && (streaming ? <Bubble role="assistant" text={streaming} /> : <Text style={s.typing}>Koç yazıyor…</Text>)}
          {error && <Text style={s.error}>{error}</Text>}

          {chat.length === 0 && !busy && (
            <View style={s.suggestions}>
              {coachSuggestions(latest?.analysis).map((t) => (
                <Chip key={t} label={t} onPress={() => send(t)} />
              ))}
            </View>
          )}
          <Text style={s.disclaimer}>Koç genel bilgi verir, tıbbi tavsiye yerine geçmez.</Text>
        </ScrollView>

        {coachLeft <= 0 && !isPro ? (
          <Pressable accessibilityRole="button" onPress={() => router.push('/paywall')} style={s.lockBar}>
            <IconLock size={18} color={colors.primary} />
            <Text style={s.lockText}>Bugünkü ücretsiz mesajların bitti. Pro ile koçla istediğin kadar konuş.</Text>
          </Pressable>
        ) : (
          <View style={s.inputBar}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Koçuna bir şey sor…"
              placeholderTextColor={colors.faint}
              style={s.input}
              multiline
              maxLength={800}
              accessibilityLabel="Mesaj"
              onSubmitEditing={() => send(input)}
              blurOnSubmit={false}
              {...(Platform.OS === 'web'
                ? {
                    onKeyPress: (e: any) => {
                      if (e.nativeEvent.key === 'Enter' && !e.nativeEvent.shiftKey) {
                        e.preventDefault?.();
                        send(input);
                      }
                    },
                  }
                : null)}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Gönder"
              disabled={!input.trim() || busy}
              onPress={() => send(input)}
              style={[s.send, (!input.trim() || busy) && { opacity: 0.4 }]}
            >
              <IconSend size={20} color={colors.onPrimary} />
            </Pressable>
          </View>
        )}
      </KeyboardAvoidingView>
    </Screen>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.divider },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.display, fontSize: 20, color: colors.text },
  clear: { minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  clearText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.danger },
  list: { padding: 16, gap: 10, paddingBottom: 24 },
  bubble: { maxWidth: '86%', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 18 },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.primary, borderBottomRightRadius: 6 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.card, borderBottomLeftRadius: 6 },
  bubbleText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.text },
  typing: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, paddingHorizontal: 4 },
  error: { fontFamily: fonts.body, fontSize: 13, color: colors.danger, paddingHorizontal: 4 },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  disclaimer: { fontFamily: fonts.body, fontSize: 11, color: colors.faint, textAlign: 'center', marginTop: 8 },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, padding: 12, borderTopWidth: 1, borderTopColor: colors.divider },
  input: {
    flex: 1,
    minHeight: 46,
    maxHeight: 120,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 15,
  },
  send: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  lockBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    margin: 12,
    padding: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(46,242,166,0.4)',
    backgroundColor: 'rgba(46,242,166,0.06)',
  },
  lockText: { flex: 1, fontFamily: fonts.bodySemi, fontSize: 13, color: colors.text },
});
