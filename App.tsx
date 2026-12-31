import React, { useState } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system";
import * as MediaLibrary from "expo-media-library";
import { FFmpegKit, ReturnCode } from "ffmpeg-kit-react-native";

const FILTERS = [
  { id: "none", label: "None", ffmpeg: "" },
  { id: "warm", label: "Warm", ffmpeg: "colortemperature=temperature=8500:mix=0.8" },
  { id: "cool", label: "Cool", ffmpeg: "colortemperature=temperature=4500:mix=0.8" },
  { id: "vivid", label: "Vivid", ffmpeg: "eq=saturation=1.5:contrast=1.2" },
  { id: "mono", label: "Mono", ffmpeg: "hue=s=0" },
  { id: "vintage", label: "Vintage", ffmpeg: "curves=r='0/0.1 0.5/0.55 1/0.9':g='0/0.05 0.5/0.5 1/0.85':b='0/0 0.5/0.4 1/0.7'" },
];

export default function App() {
  const [video, setVideo] = useState<string | null>(null);
  const [filterId, setFilterId] = useState("none");
  const [busy, setBusy] = useState(false);
  const [lastOut, setLastOut] = useState<string | null>(null);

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
    const f = FILTERS.find(x => x.id === filterId);
    const out = `${FileSystem.cacheDirectory}tienanh_${Date.now()}.mp4`;
    const vf = f?.ffmpeg ? `-vf "${f.ffmpeg}"` : "";
    const cmd = `-y -i "${video}" ${vf} -c:v libx264 -preset veryfast -crf 23 -c:a aac -b:a 192k "${out}"`;
    setBusy(true);
    try {
      const session = await FFmpegKit.execute(cmd);
      const code = await session.getReturnCode();
      if (!ReturnCode.isSuccess(code)) {
        const logs = await session.getOutput();
        throw new Error(logs?.slice(-300) ?? "export fail");
      }
      setLastOut(out);
      try {
        const perm = await MediaLibrary.requestPermissionsAsync();
        if (perm.granted) await MediaLibrary.saveToLibraryAsync(out);
      } catch {}
      Alert.alert("Xong", "Video đã lưu vào Photos");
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

      <View style={s.box}>
        <Text style={s.boxTitle}>FILTER</Text>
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
  export: { backgroundColor: "#0af", padding: 16, borderRadius: 12, alignItems: "center", marginTop: 12 },
  exportTxt: { color: "#fff", fontWeight: "800", fontSize: 15, letterSpacing: 1 },
});
