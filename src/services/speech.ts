// Servicio blindado de reconocimiento de voz y lectura en voz alta para Android WebView

class SpeechManager {
  private recognition: any = null;
  private micLocked = false;
  private listening = false;

  public isSttSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  }

  public isTtsSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  public isListening(): boolean {
    return this.listening;
  }

  public stopListening(): void {
    if (this.recognition) {
      try {
        this.recognition.onresult = null;
        this.recognition.onerror = null;
        this.recognition.onend = null;
        this.recognition.abort();
      } catch {
        // Ignorar errores nativos al abortar
      }
      this.recognition = null;
    }
    this.listening = false;
  }

  public startListening(callbacks: {
    onStart: () => void;
    onResult: (transcript: string) => void;
    onEnd: () => void;
    onError: (message: string) => void;
  }): void {
    if (this.micLocked) return;
    this.micLocked = true;
    window.setTimeout(() => {
      this.micLocked = false;
    }, 700);

    if (this.listening) {
      this.stopListening();
      callbacks.onEnd();
      return;
    }

    const SpeechRecognitionCtor =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      callbacks.onError(
        'El dictado por voz no esta disponible en el navegador interno de este dispositivo. Usa el teclado o el microfono del teclado Android.'
      );
      return;
    }

    try {
      this.stopListening();
      const rec = new SpeechRecognitionCtor();
      rec.lang = 'es-PE';
      rec.continuous = false;
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onstart = () => {
        this.listening = true;
        callbacks.onStart();
      };

      rec.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = 0; i < event.results.length; i++) {
          finalTranscript += event.results[i][0].transcript;
        }
        if (finalTranscript.trim()) {
          callbacks.onResult(finalTranscript.trim());
        }
      };

      rec.onerror = (event: any) => {
        this.listening = false;
        this.recognition = null;
        const code = event?.error || 'desconocido';
        if (code === 'not-allowed') {
          callbacks.onError('Permiso de microfono denegado. Habilitalo en Ajustes de Android.');
        } else if (code !== 'no-speech' && code !== 'aborted') {
          callbacks.onError(`Error de microfono (${code}). Puedes usar el dictado del teclado Android.`);
        }
        callbacks.onEnd();
      };

      rec.onend = () => {
        this.listening = false;
        this.recognition = null;
        callbacks.onEnd();
      };

      this.recognition = rec;
      rec.start();
    } catch {
      this.listening = false;
      this.recognition = null;
      callbacks.onError('No se pudo iniciar el microfono en este dispositivo.');
      callbacks.onEnd();
    }
  }

  public stopSpeaking(): void {
    if (!this.isTtsSupported()) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }

  public speak(text: string, onEnd?: () => void): void {
    if (!this.isTtsSupported()) {
      onEnd?.();
      return;
    }
    this.stopSpeaking();

    const clean = text.replace(/[*_#`~]/g, '').replace(/\s+/g, ' ').trim();
    if (!clean) {
      onEnd?.();
      return;
    }

    try {
      const utterance = new SpeechSynthesisUtterance(clean);
      const voices = window.speechSynthesis.getVoices();
      const spanish =
        voices.find((v) => v.lang === 'es-PE') ||
        voices.find((v) => v.lang === 'es-MX' || v.lang === 'es-CO') ||
        voices.find((v) => v.lang.startsWith('es'));

      if (spanish) {
        utterance.voice = spanish;
        utterance.lang = spanish.lang;
      } else {
        utterance.lang = 'es-ES';
      }

      utterance.rate = 0.95;
      utterance.onend = () => onEnd?.();
      utterance.onerror = () => onEnd?.();
      window.speechSynthesis.speak(utterance);
    } catch {
      onEnd?.();
    }
  }
}

export const speechManager = new SpeechManager();
