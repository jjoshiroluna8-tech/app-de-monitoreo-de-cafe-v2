import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Image as ImageIcon,
  Loader2,
  Mic,
  MicOff,
  Send,
  Trash2,
  Volume2,
  VolumeX,
  X,
  AlertTriangle,
} from 'lucide-react';
import { AppConfig, CapturedPhotoResult, ChatMessage, TelemetryReading } from '../types';
import { captureHighResPhoto } from '../services/camera';
import { askGeminiEngineer } from '../services/gemini';
import { speechManager } from '../services/speech';
import { clearChatMessages, getChatMessages, saveChatMessage } from '../services/db';

interface ChatViewProps {
  config: AppConfig;
  telemetry: TelemetryReading;
  pendingQuestion: string | null;
  onClearPendingQuestion: () => void;
  onGoToSettings: () => void;
}

export const ChatView: React.FC<ChatViewProps> = ({
  config,
  telemetry,
  pendingQuestion,
  onClearPendingQuestion,
  onGoToSettings,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [photo, setPhoto] = useState<CapturedPhotoResult | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    getChatMessages().then((saved) => {
      if (saved.length > 0) {
        setMessages(saved);
      } else {
        const welcome: ChatMessage = {
          id: 'welcome_0',
          sender: 'ingeniero',
          text: `Hola ${config.operatorName || 'operador'}. Soy el Ingeniero Asesor de Helyosinth. Puedes escribir tu consulta, usar el microfono o tomar una foto en alta resolucion con la camara principal de tu celular para analizar hojas de cafe, sustrato o circuitos.`,
          timestamp: Date.now(),
        };
        setMessages([welcome]);
      }
    });

    return () => {
      speechManager.stopListening();
      speechManager.stopSpeaking();
    };
  }, [config.operatorName]);

  useEffect(() => {
    if (pendingQuestion) {
      setInputText(pendingQuestion);
      onClearPendingQuestion();
    }
  }, [pendingQuestion, onClearPendingQuestion]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const handleCapturePhoto = async (mode: 'camera' | 'gallery') => {
    setStatusNotice(null);
    try {
      const result = await captureHighResPhoto(mode);
      if (result) {
        setPhoto(result);
        if (!inputText.trim()) {
          setInputText('Analiza esta foto en detalle y dime que observas y que accion recomiendas.');
        }
      }
    } catch (err: unknown) {
      setStatusNotice(
        err instanceof Error ? err.message : 'No se pudo obtener la fotografia.'
      );
    }
  };

  const handleToggleMic = () => {
    setStatusNotice(null);
    speechManager.startListening({
      onStart: () => setIsListening(true),
      onResult: (transcript) => {
        setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      },
      onEnd: () => setIsListening(false),
      onError: (msg) => setStatusNotice(msg),
    });
  };

  const handleToggleSpeak = (msg: ChatMessage) => {
    if (speakingId === msg.id) {
      speechManager.stopSpeaking();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(msg.id);
    speechManager.speak(msg.text, () => setSpeakingId(null));
  };

  const handleSend = async () => {
    const question = inputText.trim();
    if ((!question && !photo) || isSending) return;

    setStatusNotice(null);
    const effectiveQuestion =
      question || 'Analiza esta fotografia en relacion con el proyecto Helyosinth.';

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      sender: 'user',
      text: effectiveQuestion,
      imageDataUrl: photo?.dataUrl,
      imageMeta: photo?.sourceLabel,
      timestamp: Date.now(),
    };

    const attachedImage = photo?.dataUrl || null;

    setMessages((prev) => [...prev, userMsg]);
    await saveChatMessage(userMsg);
    setInputText('');
    setPhoto(null);
    setIsSending(true);

    try {
      const reply = await askGeminiEngineer({
        apiKey: config.geminiApiKey,
        model: config.geminiModel,
        question: effectiveQuestion,
        operatorName: config.operatorName,
        telemetry,
        imageDataUrl: attachedImage,
      });

      const botMsg: ChatMessage = {
        id: `bot_${Date.now()}`,
        sender: 'ingeniero',
        text: reply,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, botMsg]);
      await saveChatMessage(botMsg);

      if (config.autoSpeak) {
        setSpeakingId(botMsg.id);
        speechManager.speak(reply, () => setSpeakingId(null));
      }
    } catch (err: unknown) {
      const errText =
        err instanceof Error ? err.message : 'Error de conexion al consultar Gemini.';
      const errMsg: ChatMessage = {
        id: `err_${Date.now()}`,
        sender: 'ingeniero',
        text: errText,
        timestamp: Date.now(),
        isError: true,
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsSending(false);
    }
  };

  const handleClearChat = async () => {
    speechManager.stopSpeaking();
    setSpeakingId(null);
    await clearChatMessages();
    setMessages([
      {
        id: `reset_${Date.now()}`,
        sender: 'ingeniero',
        text: 'Historial limpiado. En que te ayudo ahora?',
        timestamp: Date.now(),
      },
    ]);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-136px)]">
      {/* Barra superior del chat */}
      <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-sm font-black">Ingeniero IA ({config.geminiModel})</h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Camara trasera principal HD + telemetria en vivo
          </p>
        </div>

        <button
          type="button"
          onClick={handleClearChat}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Limpiar</span>
        </button>
      </div>

      {/* Aviso si falta API Key */}
      {!config.geminiApiKey.trim() && (
        <div className="mb-3 rounded-xl border border-amber-500 bg-amber-50 dark:bg-amber-950/50 p-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Falta configurar tu API Key (AIzaSy...) para usar Gemini real.</span>
          </div>
          <button
            type="button"
            onClick={onGoToSettings}
            className="rounded-lg bg-amber-600 text-white px-2.5 py-1 text-xs font-bold shrink-0"
          >
            Configurar
          </button>
        </div>
      )}

      {/* Mensajes */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[88%] rounded-2xl p-3.5 text-sm leading-relaxed shadow-sm ${
                  isUser
                    ? 'bg-sage-700 text-white rounded-tr-sm'
                    : msg.isError
                    ? 'bg-rose-50 dark:bg-rose-950/70 border border-rose-500 text-rose-900 dark:text-rose-100 rounded-tl-sm'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-tl-sm'
                }`}
              >
                {!isUser && !msg.isError && (
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-sage-700 dark:text-sage-400">
                      Ingeniero Helyosinth
                    </span>
                    {speechManager.isTtsSupported() && (
                      <button
                        type="button"
                        onClick={() => handleToggleSpeak(msg)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-sage-700"
                      >
                        {speakingId === msg.id ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5 text-rose-600" />
                            <span>Detener</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Escuchar</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}

                {msg.imageDataUrl && (
                  <div className="mb-2 overflow-hidden rounded-xl border border-black/10">
                    <img
                      src={msg.imageDataUrl}
                      alt="Foto enviada"
                      className="w-full max-h-64 object-cover"
                    />
                    {msg.imageMeta && (
                      <div className="bg-black/60 text-white text-[10px] px-2 py-1">
                        {msg.imageMeta}
                      </div>
                    )}
                  </div>
                )}

                <p className="whitespace-pre-line">{msg.text}</p>
              </div>
            </div>
          );
        })}

        {isSending && (
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 px-2 py-1">
            <Loader2 className="w-4 h-4 animate-spin text-sage-600" />
            <span>Analizando con Google Gemini...</span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Aviso de estado de microfono/camara */}
      {statusNotice && (
        <div className="mt-2 rounded-xl bg-slate-800 text-white px-3 py-2 text-xs flex items-center justify-between gap-2">
          <span>{statusNotice}</span>
          <button type="button" onClick={() => setStatusNotice(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Previsualizacion de foto capturada */}
      {photo && (
        <div className="mt-2 rounded-xl border border-sage-500 bg-sage-50 dark:bg-sage-950/40 p-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src={photo.dataUrl}
              alt="Vista previa"
              className="w-14 h-14 rounded-lg object-cover border border-sage-600"
            />
            <div>
              <p className="text-xs font-extrabold">Foto lista para analizar</p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">{photo.sourceLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPhoto(null)}
            className="p-1.5 rounded-lg bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-200"
            aria-label="Quitar foto"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Barra inferior de entrada */}
      <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => handleCapturePhoto('camera')}
          disabled={isSending}
          title="Tomar foto con camara principal HD"
          className="w-11 h-11 rounded-xl bg-sage-100 dark:bg-slate-800 text-sage-800 dark:text-sage-300 flex items-center justify-center shrink-0 active:scale-95"
        >
          <Camera className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => handleCapturePhoto('gallery')}
          disabled={isSending}
          title="Elegir foto de la galeria"
          className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0 active:scale-95"
        >
          <ImageIcon className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={handleToggleMic}
          disabled={isSending}
          title="Dictar por voz"
          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 active:scale-95 ${
            isListening
              ? 'bg-rose-600 text-white animate-pulse'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder="Escribe tu pregunta..."
          className="flex-1 h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm focus:outline-none focus:border-sage-600"
        />

        <button
          type="button"
          onClick={handleSend}
          disabled={isSending || (!inputText.trim() && !photo)}
          className="w-11 h-11 rounded-xl bg-sage-700 hover:bg-sage-800 text-white flex items-center justify-center shrink-0 active:scale-95 disabled:opacity-40"
          aria-label="Enviar"
        >
          {isSending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
};
