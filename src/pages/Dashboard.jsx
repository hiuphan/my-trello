import React, { useEffect, useState, useRef } from "react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { v4 as uuid } from "uuid";
import axios from "axios";
import { io } from "socket.io-client";

const DEFAULT_LISTS = [
  { id: "icebox", title: "Icebox", cards: [] },
  { id: "backlog", title: "Backlog", cards: [] },
  { id: "ongoing", title: "Ongoing", cards: [] },
  { id: "review", title: "Waiting for review", cards: [] },
  { id: "done", title: "Done", cards: [] },
];

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || null;

export default function Dashboard({ token }) {
  const [lists, setLists] = useState(DEFAULT_LISTS);
  const [newTaskText, setNewTaskText] = useState("");
  const [selectedList, setSelectedList] = useState("icebox");
  const bcRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    const hasAny = DEFAULT_LISTS.some(l => l.cards && l.cards.length);
    if (!hasAny) {
      setLists(prev =>
        prev.map(l => {
          if (l.id === "icebox")
            return {
              ...l,
              cards: [{ id: uuid(), title: "Welcome! Try drag & drop", description: "Move me between lists" }],
            };
          if (l.id === "backlog")
            return {
              ...l,
              cards: [{ id: uuid(), title: "Create boards later", description: "You can create multiple boards" }],
            };
          return l;
        })
      );
    }
  }, []);

  useEffect(() => {
    try {
      bcRef.current = new BroadcastChannel("rt-board");
      bcRef.current.onmessage = ev => {
        const { type, payload } = ev.data || {};
        handleRemoteEvent(type, payload, false);
      };
    } catch (e) {
      bcRef.current = null;
    }

    if (SOCKET_URL) {
      try {
        socketRef.current = io(SOCKET_URL, { autoConnect: true });
        socketRef.current.on("connect", () => console.log("socket connected", socketRef.current.id));
        socketRef.current.on("board:update", payload => handleRemoteEvent("board:update", payload, true));
      } catch (err) {
        console.warn("socket connection failed", err);
      }
    }

    return () => {
      if (bcRef.current) bcRef.current.close();
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, []);

  function broadcast(type, payload) {
    if (bcRef.current) bcRef.current.postMessage({ type, payload });
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit("board:update", payload);
    }
  }

  function handleRemoteEvent(type, payload) {
    if (type === "board:update" && payload) setLists(payload);
  }

  function persistAndBroadcast(nextLists) {
    setLists(nextLists);
    broadcast("board:update", nextLists);
  }

  const onDragEnd = result => {
    const { source, destination } = result;
    if (!destination) return;
    const srcListId = source.droppableId;
    const dstListId = destination.droppableId;
    const srcIndex = source.index;
    const dstIndex = destination.index;
    if (srcListId === dstListId && srcIndex === dstIndex) return;

    const next = JSON.parse(JSON.stringify(lists));
    const srcList = next.find(l => l.id === srcListId);
    const dstList = next.find(l => l.id === dstListId);
    const [moved] = srcList.cards.splice(srcIndex, 1);
    dstList.cards.splice(dstIndex, 0, moved);
    persistAndBroadcast(next);
  };

  const addTask = () => {
    if (!newTaskText.trim()) return;
    const next = JSON.parse(JSON.stringify(lists));
    const list = next.find(l => l.id === selectedList);
    list.cards.unshift({ id: uuid(), title: newTaskText.trim(), description: "" });
    setNewTaskText("");
    persistAndBroadcast(next);
  };

  const deleteTask = (listId, taskId) => {
    const next = lists.map(l => (l.id !== listId ? l : { ...l, cards: l.cards.filter(c => c.id !== taskId) }));
    persistAndBroadcast(next);
  };

  return (
    <div className="app">
      <header className="header">
        <h1>🚀 Mini Trello — Real Time Board</h1>
        <div className="create-row">
          <select value={selectedList} onChange={e => setSelectedList(e.target.value)}>
            {lists.map(l => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </select>
          <input
            placeholder="New task title"
            value={newTaskText}
            onChange={e => setNewTaskText(e.target.value)}
            onKeyDown={e => e.key === "Enter" && addTask()}
          />
          <button onClick={addTask}>Add</button>
        </div>
      </header>

      <main className="board">
        <DragDropContext onDragEnd={onDragEnd}>
          {lists.map(list => (
            <Droppable droppableId={list.id} key={list.id}>
              {provided => (
                <section className="column" ref={provided.innerRef} {...provided.droppableProps}>
                  <h2>
                    {list.title} <span className="count">({list.cards.length})</span>
                  </h2>
                  <div className="cards">
                    {list.cards.map((card, index) => (
                      <Draggable draggableId={card.id} index={index} key={card.id}>
                        {prov => (
                          <article className="card" ref={prov.innerRef} {...prov.draggableProps} {...prov.dragHandleProps}>
                            <div className="card-header">
                              <strong>{card.title}</strong>
                              <button className="del" onClick={() => deleteTask(list.id, card.id)}>
                                ✕
                              </button>
                            </div>
                            {card.description && <p className="desc">{card.description}</p>}
                          </article>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                </section>
              )}
            </Droppable>
          ))}
        </DragDropContext>
      </main>

      <footer className="footer">
        <small>
          Real-time simulated via BroadcastChannel (works across tabs). Connect a Socket.IO backend for multi-user across devices.
        </small>
      </footer>
    </div>
  );
}
