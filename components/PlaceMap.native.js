import React from "react";
import { View } from "react-native";
import MapView, { Marker } from "react-native-maps";

export default function PlaceMap({ latitude, longitude, height = 190 }) {
  const point = { latitude, longitude };
  return (
    <View style={{ height, borderRadius: 14, overflow: "hidden" }}>
      <MapView style={{ flex: 1 }} region={{ ...point, latitudeDelta: 0.012, longitudeDelta: 0.012 }}>
        <Marker coordinate={point} />
      </MapView>
    </View>
  );
}
