import React from "react";
import { Linking, Platform, Pressable, Text, View } from "react-native";
import MapView, { Marker } from "react-native-maps";

// Android closes the app if a Google map opens without a Google Maps key.
// Until there is one, Android gets a button to the phone's own maps app.
export const mapsWork = Platform.OS === "ios" || process.env.EXPO_PUBLIC_ANDROID_MAPS === "yes";

export default function PlaceMap({ latitude, longitude, height = 190 }) {
  const point = { latitude, longitude };
  if (!mapsWork)
    return (
      <Pressable
        onPress={() => Linking.openURL(`geo:${latitude},${longitude}?q=${latitude},${longitude}`).catch(() => {})}
        accessibilityRole="button"
        style={{ minHeight: 56, borderRadius: 14, borderWidth: 1.5, borderColor: "#D9D3C3", backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }}
      >
        <Text style={{ fontSize: 17, fontWeight: "700", color: "#0B1F4B" }}>Open in Maps</Text>
      </Pressable>
    );
  return (
    <View style={{ height, borderRadius: 14, overflow: "hidden" }}>
      <MapView style={{ flex: 1 }} region={{ ...point, latitudeDelta: 0.012, longitudeDelta: 0.012 }}>
        <Marker coordinate={point} />
      </MapView>
    </View>
  );
}
