import { useCallback, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import {
  CameraView,
  useCameraPermissions,
  useMicrophonePermissions,
} from 'expo-camera';

import { PrayingHandsIcon } from '../components/PrayingHandsMark';
import { WishSubmissionOverlay } from '../components/WishSendingPulse';

type Props = {
  onClose: () => void;
  /** Called after user confirms preview (“submit”). */
  onSubmitWish: (cacheUri: string) => Promise<void>;
};

export function RecordWishScreen({ onClose, onSubmitWish }: Props) {
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView>(null);
  const recordPromiseRef = useRef<
    Promise<{ uri: string } | undefined> | undefined
  >(undefined);

  const [cameraPermission, requestCamera] = useCameraPermissions();
  const [micPermission, requestMic] = useMicrophonePermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [recording, setRecording] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  /** Recording rules modal must be dismissed before tapping record. Resets on retake. */
  const [recordingRulesAck, setRecordingRulesAck] = useState(false);

  const grantsOk =
    cameraPermission?.granted === true && micPermission?.granted === true;

  const retake = useCallback(() => {
    setPreviewUri(null);
    setRecording(false);
    recordPromiseRef.current = undefined;
    setRecordingRulesAck(false);
  }, []);

  const finalizeRecordingStop = async () => {
    if (!cameraRef.current) return;

    cameraRef.current.stopRecording?.();
    const video = await recordPromiseRef.current;
    recordPromiseRef.current = undefined;
    setRecording(false);

    if (video?.uri) {
      setPreviewUri(video.uri);
    }
  };

  const toggleRecord = async () => {
    if (
      !grantsOk ||
      !cameraReady ||
      !cameraRef.current ||
      submitting ||
      !recordingRulesAck
    ) {
      return;
    }

    if (!recording) {
      setRecording(true);
      try {
        recordPromiseRef.current = cameraRef.current.recordAsync({
          maxDuration: 180,
        });
      } catch {
        setRecording(false);
        recordPromiseRef.current = undefined;
      }
      return;
    }

    try {
      await finalizeRecordingStop();
    } catch {
      setRecording(false);
      Alert.alert(
        'Recording error',
        'Could not finalize this clip — try recording again.',
      );
    }
  };

  const handleSubmitWish = async () => {
    if (!previewUri) return;

    setSubmitting(true);
    try {
      await onSubmitWish(previewUri);
    } catch {
      Alert.alert(
        'Could not submit',
        'Something went wrong submitting this wish. Try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!cameraPermission) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#ffffff" size="large" />
      </View>
    );
  }

  const showCam = grantsOk && !previewUri;
  const showRecordingRulesModal = showCam && cameraReady && !recordingRulesAck;

  return (
    <View style={styles.root}>
      <Modal
        animationType="fade"
        transparent
        visible={showRecordingRulesModal}
        statusBarTranslucent
        onRequestClose={() => {
          /* require explicit choice */
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.rulesCard, { marginBottom: insets.bottom + 12 }]}>
            <Text style={styles.rulesTitle}>Before recording</Text>
            <Text style={styles.rulesTitleKo}>촬영 전 안내</Text>
            <Text style={styles.rulesBody}>
              Your <Text style={styles.rulesEmphasis}>name</Text>, a clear{' '}
              <Text style={styles.rulesEmphasis}>photo of you</Text> (face in
              frame), and your <Text style={styles.rulesEmphasis}>date of birth</Text>{' '}
              must be included—say them clearly on camera (before or with your
              wish).
            </Text>
            <Text style={styles.rulesBodyKo}>
              영상에 본인의{' '}
              <Text style={styles.rulesEmphasisKo}>이름</Text>, 확인 가능한{' '}
              <Text style={styles.rulesEmphasisKo}>사진 · 얼굴</Text>,{' '}
              <Text style={styles.rulesEmphasisKo}>생년월일</Text>이 담겨야
              합니다. <Text style={styles.rulesEmphasisKo}>사주</Text> 확인에
              쓰이는 출생 정보이니 카메라에 분명히 말해 주세요.
            </Text>
            <Pressable
              style={styles.rulesPrimary}
              onPress={() => setRecordingRulesAck(true)}
            >
              <Text style={styles.rulesPrimaryLabel}>I understand · 계속하기</Text>
            </Pressable>
            <Pressable style={styles.rulesSecondary} onPress={onClose}>
              <Text style={styles.rulesSecondaryLabel}>Go back · 나가기</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {submitting ? <WishSubmissionOverlay /> : null}

      {grantsOk && previewUri ? (
        <>
          <Video
            style={styles.camera}
            source={{ uri: previewUri }}
            resizeMode={ResizeMode.CONTAIN}
            shouldPlay
            isMuted
            isLooping
            useNativeControls={false}
          />
          <View
            style={[
              styles.previewBar,
              { paddingBottom: Math.max(insets.bottom, 36) },
            ]}
          >
            <Pressable style={styles.retakeBtn} onPress={retake}>
              <Text style={styles.retakeLabel}>Retake</Text>
            </Pressable>
            <Pressable
              disabled={submitting}
              style={styles.submitBtn}
              onPress={() => void handleSubmitWish()}
            >
              <Text style={styles.submitLabel}>Submit wish</Text>
            </Pressable>
          </View>
        </>
      ) : showCam ? (
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing="front"
          mode="video"
          onCameraReady={() => setCameraReady(true)}
          mute={false}
        />
      ) : (
        <View style={[styles.camera, styles.permBox]}>
          <Text style={styles.permTitle}>Camera & microphone</Text>
          <Text style={styles.permBody}>
            Allow access to record your wish in selfie mode.
          </Text>
          <Pressable
            style={styles.secondaryBtn}
            onPress={async () => {
              await requestCamera();
              await requestMic();
            }}
          >
            <Text style={styles.secondaryBtnText}>Grant permissions</Text>
          </Pressable>
        </View>
      )}

      <View style={[styles.overlayTop, { top: Math.max(insets.top, 12) + 8 }]}>
        <Pressable
          hitSlop={12}
          onPress={() => {
            if (previewUri && !submitting) {
              Alert.alert(
                'Discard recording?',
                'You have a clip waiting to submit.',
                [
                  { text: 'Stay', style: 'cancel' },
                  { text: 'Leave', style: 'destructive', onPress: onClose },
                ],
              );
              return;
            }
            if (!recording && !submitting) onClose();
          }}
          style={styles.closePill}
        >
          <Text style={styles.closeLabel}>←</Text>
        </Pressable>
      </View>

      {showCam ? (
        <View style={styles.overlayBottom}>
          {!cameraReady ? (
            <Text style={styles.hint}>Preparing camera…</Text>
          ) : (
            <>
              <Text style={styles.hint}>
                {recording
                  ? 'Tap again to finish.'
                  : recordingRulesAck
                    ? 'Speak your wish — tap the hands to start.'
                    : 'Acknowledge the notice above — then tap the hands to record.'}
              </Text>
              <Pressable
                disabled={submitting || !cameraReady || !recordingRulesAck}
                onPress={() => void toggleRecord()}
                style={[styles.captureRing, recording && styles.captureRingActive]}
              >
                <PrayingHandsIcon size={44} />
              </Pressable>
            </>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  centered: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  permBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: '#000',
  },
  permTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 10,
    textAlign: 'center',
  },
  permBody: {
    fontSize: 15,
    lineHeight: 22,
    color: 'rgba(255,255,255,0.65)',
    textAlign: 'center',
    marginBottom: 22,
  },
  secondaryBtn: {
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: 8,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
  },
  secondaryBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  overlayTop: {
    position: 'absolute',
    left: 18,
    right: 18,
    zIndex: 20,
  },
  closePill: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  closeLabel: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '400',
  },
  overlayBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingBottom: 44,
    paddingHorizontal: 24,
    alignItems: 'center',
    paddingTop: 24,
    backgroundColor: 'rgba(0,0,0,0.88)',
    zIndex: 10,
  },
  previewBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 12,
    backgroundColor: 'rgba(0,0,0,0.88)',
    zIndex: 10,
  },
  retakeBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 8,
    backgroundColor: '#222',
    borderWidth: 1,
    borderColor: '#444',
    alignItems: 'center',
  },
  retakeLabel: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  submitBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 8,
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  submitLabel: {
    color: '#111',
    fontSize: 16,
    fontWeight: '700',
  },
  hint: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 22,
    lineHeight: 20,
  },
  captureRing: {
    width: 86,
    height: 86,
    borderRadius: 999,
    borderWidth: 2.5,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  captureRingActive: {
    borderColor: '#ff5555',
    backgroundColor: 'rgba(255,85,85,0.08)',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 24,
  },
  rulesCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#141414',
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingVertical: 22,
    paddingHorizontal: 20,
  },
  rulesTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
    textAlign: 'center',
  },
  rulesTitleKo: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  rulesBody: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 14,
    textAlign: 'center',
  },
  rulesBodyKo: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 20,
    textAlign: 'center',
  },
  rulesEmphasis: {
    fontWeight: '700',
    color: '#fff',
  },
  rulesEmphasisKo: {
    fontWeight: '700',
    color: '#ffb3b3',
  },
  rulesPrimary: {
    backgroundColor: '#ffffff',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  rulesPrimaryLabel: {
    color: '#111',
    fontSize: 16,
    fontWeight: '700',
  },
  rulesSecondary: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  rulesSecondaryLabel: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 15,
    fontWeight: '500',
  },
});
