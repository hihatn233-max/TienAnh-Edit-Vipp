import React, { useState } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system";
import * as MediaLibrary from "expo-media-library";
import { Video, ResizeMode } from "expo-av";

type Filter = {
  id: string;
  label: string;
  overlay: string | null;    // màu tint preview (cosmetic)
  opacity: number;
};

const FILTERS: Filter[] = [
  { id: "none",    label: "None",    overlay: null,      opacity: 0 },
  { id: "warm",    label: "Warm",    overlay: "#ff8a3d", opacity: 0.18 },
  { id: "cool",    label: "Cool",    overlay: "#3da0ff", opacity: 0.18 },
  { id: "vivid",   label: "Vivid",   overlay: "#ff2d8a", opacity: 0.12 },
  { id: "mono",    label: "Mono",    overlay: "#808080", opacity: 0.55 },
  { id: "vintage", label: "Vintage", overlay: "#8b6b3d", opacity: 0.25 },
];

export default function App() {
  const [video, setVideo] = useState<string | null>(null);
  const [filterId, setFilterId] = useState("none");
  const [busy, setBusy] = useState(false);
  const [lastOut, setLastOut] = useState<string | null>(null);

  const active = FILTERS.find(f => f.id === filterId) ?? FILTERS[0];

  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      quality: 1,
    });
    if (!r.canceled && r.assets?.[0]) {
      setVideo(r.assets[0].uri);
      setLastOut(null);
    }
  };

  const exportVideo = async () => {
    if (!video) return Alert.alert("Chưa có video");
    setBusy(true);
    try {
      // v3.2 boot: copy clip ra file output.
      // filter thật (FFmpeg/AVFoundation) sẽ ship chunk sau.
      const out = `${FileSystem.cacheDirectory}tienanh_${Date.now()}.mp4`;
      await FileSystem.copyAsync({ from: video, to: out });
      setLastOut(out);
      try {
        const perm = await MediaLibrary.requestPermissionsAsync();
        if (perm.granted) await MediaLibrary.saveToLibraryAsync(out);
      } catch {}
      Alert.alert("Xong", "Video đã lưu vào Photos (chưa apply filter)");
    } catch (e: any) {
      Alert.alert("Lỗi", String(e?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={s.root}>
      <StatusBar style="light" />
      <Text style={s.title}>TienAnh Editor v3.2</Text>

      <View style={s.box}>
        <Text style={s.boxTitle}>VIDEO</Text>
        <TouchableOpacity style={s.btn} onPress={pick}>
          <Text style={s.btnTxt}>{video ? "Đổi video" : "+ Chọn video"}</Text>
        </TouchableOpacity>
        {video && <Text style={s.small} numberOfLines={1}>{video.split("/").pop()}</Text>}
      </View>

      {video && (
        <View style={s.previewWrap}>
          <Video
            source={{ uri: video }}
            style={s.preview}
            resizeMode={ResizeMode.CONTAIN}
            useNativeControls
            isLoop
          />
          {active.overlay && (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: active.overlay, opacity: active.opacity },
              ]}
            />
          )}
        </View>
      )}

      <View style={s.box}>
        <Text style={s.boxTitle}>FILTER (preview)</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>
          {FILTERS.map(f => {
            const on = filterId === f.id;
            return (
              <TouchableOpacity key={f.id} style={[s.chip, on && s.chipOn]} onPress={() => setFilterId(f.id)}>
                <Text style={[s.chipTxt, on && s.chipTxtOn]}>{f.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <TouchableOpacity
        style={[s.export, (busy || !video) && { opacity: 0.5 }]}
        onPress={exportVideo}
        disabled={busy || !video}
      >
        <Text style={s.exportTxt}>{busy ? "Đang xuất..." : "EXPORT"}</Text>
      </TouchableOpacity>
      {busy && <ActivityIndicator color="#0af" style={{ marginTop: 12 }} />}
      {lastOut && <Text style={s.small}>✓ {lastOut.split("/").pop()}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0a0a", paddingTop: 60, paddingHorizontal: 16 },
  title: { color: "#fff", fontSize: 20, fontWeight: "800", marginBottom: 24 },
  box: { backgroundColor: "#1a1a1a", borderRadius: 12, padding: 16, marginBottom: 12 },
  boxTitle: { color: "#888", fontSize: 11, fontWeight: "800", letterSpacing: 1.2, marginBottom: 10 },
  btn: { backgroundColor: "#0af", padding: 12, borderRadius: 8, alignItems: "center" },
  btnTxt: { color: "#fff", fontWeight: "700" },
  small: { color: "#666", fontSize: 11, marginTop: 8 },
  row: { gap: 8, paddingRight: 12 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, backgroundColor: "#2a2a2a", borderRadius: 20, marginRight: 8 },
  chipOn: { backgroundColor: "#0af" },
  chipTxt: { color: "#aaa", fontWeight: "700", fontSize: 12 },
  chipTxtOn: { color: "#fff" },
  previewWrap: { width: "100%", aspectRatio: 16 / 9, backgroundColor: "#000", borderRadius: 12, overflow: "hidden", marginBottom: 12 },
  preview: { flex: 1 },
  export: { backgroundColor: "#0af", padding: 16, borderRadius: 12, alignItems: "center", marginTop: 12 },
  exportTxt: { color: "#fff", fontWeight: "800", fontSize: 15, letterSpacing: 1 },
});
