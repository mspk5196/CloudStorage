import React, { useState } from 'react';
import {
    Text,
    View,
    FlatList,
    TouchableOpacity,
    Alert,
} from 'react-native';
import { styles } from './SharedPage.styles';

export default function SharedPage() {
    const [sharedLinks, setSharedLinks] = useState([
        { id: 'sh-1', fileName: 'Q3_Financial_Summary.xlsx', link: 'http://localhost:3001/s/8f921a', downloads: 14, createdAt: '2026-07-24' },
        { id: 'sh-2', fileName: 'Brand_Assets.zip', link: 'http://localhost:3001/s/3b772c', downloads: 42, createdAt: '2026-07-26' },
    ]);

    const handleCopy = (link) => {
        Alert.alert('Share Link', link);
    };

    const renderItem = ({ item }) => (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <Text style={styles.icon}>🔗</Text>
                <View style={styles.headerDetails}>
                    <Text style={styles.fileName}>{item.fileName}</Text>
                    <Text style={styles.linkText}>{item.link}</Text>
                </View>
            </View>
            <View style={styles.cardFooter}>
                <Text style={styles.metaText}>📥 {item.downloads} downloads • {item.createdAt}</Text>
                <TouchableOpacity style={styles.copyBtn} onPress={() => handleCopy(item.link)}>
                    <Text style={styles.copyBtnText}>Copy Link</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Shared Links & Files</Text>
            </View>

            <FlatList
                data={sharedLinks}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                    <View style={styles.centerContainer}>
                        <Text style={styles.emptyText}>No public share links created yet</Text>
                    </View>
                }
            />
        </View>
    );
}
