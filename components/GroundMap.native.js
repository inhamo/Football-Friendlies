import React from "react";
import { StyleSheet, Text, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { mapsWork } from "./PlaceMap";

export default function GroundMap({ coordinate, onChange }) {
  const point = coordinate || { latitude: -17.8249, longitude: 31.053 };
  if (!mapsWork)
    return (
      <Text style={{ fontSize: 16, lineHeight: 23, color: "#4A5363", paddingVertical: 10 }}>
        {coordinate ? "Your ground is on the map." : "Stand at the ground and press Use my location."}
      </Text>
    );
  return (
    <View style={styles.frame}>
      <MapView
        style={styles.map}
        region={{
          ...point,
          latitudeDelta: 0.12,
          longitudeDelta: 0.12,
        }}
        onPress={(event) => onChange?.(event.nativeEvent.coordinate)}
      >
        <Marker
          coordinate={point}
          draggable
          onDragEnd={(event) => onChange?.(event.nativeEvent.coordinate)}
        />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    height: 220,
    overflow: "hidden",
    borderRadius: 12,
  },
  map: { flex: 1 },
});
