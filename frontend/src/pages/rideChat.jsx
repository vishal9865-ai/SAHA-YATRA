import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { io } from "socket.io-client";

import API from "../services/api";
import { useAuth } from "../context/AuthContext";

import "./rideChat.css";

function RideChat() {
    const { rideId } = useParams();
    const { user, token } = useAuth();

    const [socket, setSocket] = useState(null);
    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");
    const [connectionStatus, setConnectionStatus] = useState("Connecting...");
    const [unreadCount, setUnreadCount] = useState(0);
    const [someoneTyping, setSomeoneTyping] = useState(false);

    const messagesEndRef = useRef(null);
    const typingTimeoutRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth"
        });
    };

    const loadUnreadCount = async () => {
        try {
            const response = await API.get("/chat/unread-counts");
            setUnreadCount(response.data.totalUnread || 0);
        } catch (err) {
            console.error("Unable to fetch unread message count:", err);
        }
    };

    const loadMessages = async () => {
        try {
            const response = await API.get(`/chat/${rideId}`);
            const loadedMessages = response.data.messages || [];

            setMessages(loadedMessages);

            await API.patch(`/chat/${rideId}/read`);
            await loadUnreadCount();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load chat messages."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!rideId || !token) return;

        const newSocket = io("http://localhost:5000", {
            auth: { token },
            transports: ["websocket", "polling"]
        });

        setSocket(newSocket);

        newSocket.on("connect", () => {
            setConnectionStatus("Connected");

            newSocket.emit("join-ride", rideId, (response) => {
                if (!response?.success) {
                    setError(
                        response?.message ||
                        "You are not allowed to access this ride chat."
                    );
                    setLoading(false);
                    return;
                }

                loadMessages();
            });
        });

        newSocket.on("connect_error", () => {
            setConnectionStatus("Connection failed");
            setError("Unable to connect to the chat server.");
            setLoading(false);
        });

        newSocket.on("disconnect", () => {
            setConnectionStatus("Disconnected");
            setSomeoneTyping(false);
        });

        newSocket.on("new-chat-message", async (newMessage) => {
            if (
                String(newMessage.ride) !== String(rideId) &&
                String(newMessage.rideId) !== String(rideId)
            ) {
                return;
            }

            setMessages((previousMessages) => {
                const alreadyExists = previousMessages.some(
                    (item) => String(item._id) === String(newMessage._id)
                );

                if (alreadyExists) return previousMessages;

                return [...previousMessages, newMessage];
            });

            const senderId =
                typeof newMessage.sender === "object"
                    ? newMessage.sender?._id
                    : newMessage.sender;

            const currentUserId = user?._id || user?.id;

            if (String(senderId) !== String(currentUserId)) {
                try {
                    await API.patch(`/chat/${rideId}/read`);
                    await loadUnreadCount();
                } catch (err) {
                    console.error("Unable to mark messages as read:", err);
                }
            }
        });

        newSocket.on("messages-seen", (data) => {
            if (String(data.rideId) !== String(rideId)) return;

            const seenIds = (data.messageIds || []).map(String);

            setMessages((previousMessages) =>
                previousMessages.map((chatMessage) =>
                    seenIds.includes(String(chatMessage._id))
                        ? {
                            ...chatMessage,
                            readBy: [
                                ...(chatMessage.readBy || []),
                                data.readerId
                            ]
                        }
                        : chatMessage
                )
            );
        });

        newSocket.on("user-typing", (data) => {
            if (String(data.rideId) === String(rideId)) {
                setSomeoneTyping(true);
            }
        });

        newSocket.on("user-stopped-typing", (data) => {
            if (String(data.rideId) === String(rideId)) {
                setSomeoneTyping(false);
            }
        });

        return () => {
            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }

            newSocket.disconnect();
        };
    }, [rideId, token]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleMessageChange = (event) => {
        const value = event.target.value;
        setMessage(value);

        if (!socket || !socket.connected) return;

        if (value.trim()) {
            socket.emit("typing", { rideId });

            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }

            typingTimeoutRef.current = setTimeout(() => {
                socket.emit("stop-typing", { rideId });
            }, 1500);
        } else {
            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }

            socket.emit("stop-typing", { rideId });
        }
    };

    const handleSendMessage = (event) => {
        event.preventDefault();

        const cleanMessage = message.trim();

        if (!cleanMessage || !socket || !socket.connected || sending) {
            return;
        }

        setSending(true);
        setError("");

        socket.emit("stop-typing", { rideId });

        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }

        socket.emit(
            "send-chat-message",
            {
                rideId,
                message: cleanMessage
            },
            (response) => {
                setSending(false);

                if (!response?.success) {
                    setError(
                        response?.message ||
                        "Message could not be sent."
                    );
                    return;
                }

                setMessage("");
            }
        );
    };

    const handleKeyDown = (event) => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            handleSendMessage(event);
        }
    };

    const getSenderId = (sender) => {
        if (!sender) return "";

        return typeof sender === "object"
            ? sender._id
            : sender;
    };

    const isMyMessage = (chatMessage) => {
        const currentUserId = user?._id || user?.id;

        return (
            String(getSenderId(chatMessage.sender)) ===
            String(currentUserId)
        );
    };

    const isMessageSeen = (chatMessage) => {
        const senderId = getSenderId(chatMessage.sender);

        return (chatMessage.readBy || []).some((reader) => {
            return String(getSenderId(reader)) !== String(senderId);
        });
    };

    const formatTime = (date) => {
        if (!date) return "";

        return new Date(date).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const getInitials = (name) => {
        if (!name) return "U";

        return name
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0].toUpperCase())
            .join("");
    };

    const isConnected = connectionStatus === "Connected";

    return (
        <main className="ride-chat-page">
            <section className="ride-chat-container">

                {/* Chat heading */}
                <header className="ride-chat-header">
                    <div className="ride-chat-heading">
                        <div className="ride-chat-heading-icon">
                            <span>✉</span>
                        </div>

                        <div>
                            <span className="ride-chat-eyebrow">
                                SAHA YATRA MESSAGES
                            </span>

                            <h2>Ride conversation</h2>

                            <p>
                                Coordinate your journey with other ride participants.
                            </p>
                        </div>
                    </div>

                    <div className="ride-chat-header-meta">
                        {unreadCount > 0 && (
                            <span className="chat-unread-count">
                                {unreadCount} unread
                            </span>
                        )}

                        <span
                            className={`chat-connection ${
                                isConnected ? "online" : "offline"
                            }`}
                        >
                            <span className="connection-dot"></span>
                            {connectionStatus}
                        </span>
                    </div>
                </header>

                {/* Conversation panel */}
                <div className="ride-chat-conversation">

                    <div className="ride-chat-messages">

                        {loading ? (
                            <div className="chat-placeholder">
                                <div className="chat-loading-indicator"></div>
                                <h3>Loading conversation</h3>
                                <p>Please wait while your messages load.</p>
                            </div>
                        ) : error && messages.length === 0 ? (
                            <div className="chat-error">
                                <h3>Unable to open chat</h3>
                                <p>{error}</p>
                            </div>
                        ) : messages.length === 0 ? (
                            <div className="chat-placeholder">
                                <div className="chat-empty-icon">
                                    <span>✉</span>
                                </div>

                                <h3>Start the conversation</h3>

                                <p>
                                    No messages here yet. Send a message to
                                    coordinate your ride.
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="chat-date-divider">
                                    <span>Conversation</span>
                                </div>

                                {messages.map((chatMessage) => {
                                    const mine = isMyMessage(chatMessage);

                                    const senderName = mine
                                        ? "You"
                                        : chatMessage.sender?.fullName ||
                                          "Ride participant";

                                    return (
                                        <div
                                            key={chatMessage._id}
                                            className={`chat-message-row ${
                                                mine
                                                    ? "my-message-row"
                                                    : "other-message-row"
                                            }`}
                                        >
                                            {!mine && (
                                                <div className="chat-message-avatar">
                                                    {getInitials(senderName)}
                                                </div>
                                            )}

                                            <div
                                                className={`chat-message-bubble ${
                                                    mine
                                                        ? "my-message"
                                                        : "other-message"
                                                }`}
                                            >
                                                <div className="chat-sender-name">
                                                    {senderName}

                                                    {!mine &&
                                                        chatMessage.sender?.role && (
                                                            <span className="chat-sender-role">
                                                                {chatMessage.sender.role}
                                                            </span>
                                                        )}
                                                </div>

                                                <p>{chatMessage.message}</p>

                                                <div className="chat-message-footer">
                                                    <span className="chat-message-time">
                                                        {formatTime(chatMessage.createdAt)}
                                                    </span>

                                                    {mine && (
                                                        <span
                                                            className={`chat-read-status ${
                                                                isMessageSeen(chatMessage)
                                                                    ? "seen"
                                                                    : ""
                                                            }`}
                                                        >
                                                            {isMessageSeen(chatMessage)
                                                                ? "✓✓ Seen"
                                                                : "✓ Sent"}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </>
                        )}

                        <div ref={messagesEndRef}></div>
                    </div>

                    {/* Typing status */}
                    {someoneTyping && (
                        <div className="chat-typing-indicator">
                            <span className="typing-dots">
                                <i></i>
                                <i></i>
                                <i></i>
                            </span>
                            Someone is typing...
                        </div>
                    )}

                    {error && messages.length > 0 && (
                        <div className="chat-inline-error">
                            {error}
                        </div>
                    )}

                    {/* Message composer */}
                    <form
                        className="ride-chat-input-area"
                        onSubmit={handleSendMessage}
                    >
                        <div className="chat-input-wrapper">
                            <textarea
                                value={message}
                                onChange={handleMessageChange}
                                onKeyDown={handleKeyDown}
                                placeholder={
                                    isConnected
                                        ? "Write a message..."
                                        : "Waiting for chat connection..."
                                }
                                maxLength={2000}
                                rows={1}
                                disabled={!isConnected}
                            />

                            <span className="chat-character-count">
                                {message.length}/2000
                            </span>
                        </div>

                        <button
                            type="submit"
                            disabled={
                                !message.trim() ||
                                sending ||
                                !isConnected
                            }
                        >
                            <span>
                                {sending ? "Sending..." : "Send message"}
                            </span>

                            <span className="chat-send-icon">↑</span>
                        </button>
                    </form>

                    <div className="chat-input-hint">
                        <span>Enter to send</span>
                        <span className="chat-hint-separator">·</span>
                        <span>Shift + Enter for a new line</span>
                        <span className="chat-hint-spacer"></span>
                        <span>Messages are shared with ride participants</span>
                    </div>
                </div>

            </section>
        </main>
    );
}

export default RideChat;